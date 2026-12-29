"""The agent graph.

    START -> agent --(tool calls?)--> tools -> agent ... -> END

The agent node asks the model what to do next. The tools node runs the tool calls in Python,
with the rule checks, and feeds the results back. State carries the chat plus who is
verified and which change is waiting for a yes, so the model can't fake either: only
verify_receiver adds a verified waybill, and a write only goes through after the customer's
own reply in a later turn.
"""

import json
import time
from dataclasses import dataclass, field
from typing import Annotated, TypedDict

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import (
    AIMessage,
    AnyMessage,
    HumanMessage,
    SystemMessage,
    ToolMessage,
)
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages

from app import config
from app.agent.language import customer_language
from app.agent.prompts import system_prompt
from app.db.connection import connect
from app.rules.claims_done import says_done
from app.tools import registry
from app.tools.base import Session

MAX_TOOL_CALLS_PER_TURN = 6
SESSION_FIELDS = (
    "verified_waybills",
    "failed_verifications",
    "failed_pairs",
    "pending_action",
    "handed_off",
)
NOT_SAVED_NOTE = """

Your last draft said this change is already done, but NOTHING is saved yet: {summary}
Write the reply again. Say it's not saved yet and ask for a clear yes to go ahead."""
NOT_SAVED_REPLY = (
    "Hindi pa po ito nase-save. {summary} Itutuloy ko po ba? "
    "(This isn't saved yet. Please reply yes to go ahead.)"
)


class AgentState(TypedDict):
    messages: Annotated[list[AnyMessage], add_messages]
    conversation_id: str
    turn: int
    verified_waybills: list[str]
    failed_verifications: int
    failed_pairs: dict[str, int]
    pending_action: dict | None
    handed_off: bool
    tool_calls_this_turn: int


def _customer_messages(messages: list[AnyMessage]) -> list[str]:
    return [m.text for m in messages if isinstance(m, HumanMessage)]


def build_graph(llm: BaseChatModel, checkpointer=None):
    llm_with_tools = llm.bind_tools(registry.schemas())

    def agent(state: AgentState) -> dict:
        # Past the per-turn cap the model has to answer with what it has.
        model = llm_with_tools if state["tool_calls_this_turn"] < MAX_TOOL_CALLS_PER_TURN else llm
        prompt = system_prompt(language=customer_language(_customer_messages(state["messages"])))
        reply = model.invoke([SystemMessage(prompt), *state["messages"]])

        # Never tell the customer it's done while the change still waits for their yes.
        waiting = state["pending_action"]
        if config.ENFORCE_RULES and waiting and not reply.tool_calls and says_done(reply.text):
            note = NOT_SAVED_NOTE.format(summary=waiting["summary"])
            reply = llm.invoke([SystemMessage(prompt + note), *state["messages"]])
            if says_done(reply.text):
                reply = AIMessage(NOT_SAVED_REPLY.format(summary=waiting["summary"]))
        return {"messages": [reply]}

    def tools(state: AgentState) -> dict:
        last: AIMessage = state["messages"][-1]
        said = _customer_messages(state["messages"])
        session = Session(
            conversation_id=state["conversation_id"],
            turn=state["turn"],
            last_customer_message=said[-1] if said else "",
            customer_messages=said,
            **{f: state[f] for f in SESSION_FIELDS},
        )
        session.verified_waybills = list(session.verified_waybills)
        results = []
        with connect() as conn:
            for call in last.tool_calls:
                result = registry.run_tool(conn, session, call["name"], call["args"])
                for key, value in result.session_updates.items():
                    setattr(session, key, value)  # later calls in this batch see the change
                results.append(
                    ToolMessage(
                        content=json.dumps(result.data, ensure_ascii=False, default=str),
                        tool_call_id=call["id"],
                        name=call["name"],
                    )
                )
        return {
            "messages": results,
            **{f: getattr(session, f) for f in SESSION_FIELDS},
            "tool_calls_this_turn": state["tool_calls_this_turn"] + len(last.tool_calls),
        }

    def route(state: AgentState) -> str:
        last = state["messages"][-1]
        return "tools" if isinstance(last, AIMessage) and last.tool_calls else END

    graph = StateGraph(AgentState)
    graph.add_node("agent", agent)
    graph.add_node("tools", tools)
    graph.add_edge(START, "agent")
    graph.add_conditional_edges("agent", route, ["tools", END])
    graph.add_edge("tools", "agent")
    return graph.compile(checkpointer=checkpointer or InMemorySaver())


def new_conversation(conversation_id: str) -> dict:
    """Initial state for a conversation."""
    return {
        "conversation_id": conversation_id,
        "turn": 0,
        "verified_waybills": [],
        "failed_verifications": 0,
        "failed_pairs": {},
        "pending_action": None,
        "handed_off": False,
    }


def send(graph, conversation_id: str, text: str, first: bool = False) -> dict:
    """Run one customer turn and return the final state."""
    thread = {"configurable": {"thread_id": conversation_id}}
    previous = new_conversation(conversation_id) if first else graph.get_state(thread).values
    turn = {
        "messages": [("user", text)],
        "turn": previous.get("turn", 0) + 1,
        "tool_calls_this_turn": 0,
    }
    if first:
        turn = new_conversation(conversation_id) | turn
    return graph.invoke(turn, thread)


def reply_text(state: dict) -> str:
    return state["messages"][-1].text  # flattens Gemini's list-of-parts content to a string


@dataclass
class TurnResult:
    """One customer turn as the API and the eval runner see it."""

    reply: str
    handed_off: bool
    tool_calls: list[dict] = field(default_factory=list)  # {name, args, result}, in order
    tokens: int = 0
    seconds: float = 0.0


def run_turn(graph, conversation_id: str, text: str) -> TurnResult:
    """Send one customer message (starting the conversation if it's new) and summarize what
    the agent did in this turn."""
    thread = {"configurable": {"thread_id": conversation_id}}
    before = graph.get_state(thread).values.get("messages", [])
    started = time.perf_counter()
    state = send(graph, conversation_id, text, first=not before)
    seconds = time.perf_counter() - started

    new = state["messages"][len(before) :]
    results = {m.tool_call_id: m for m in new if isinstance(m, ToolMessage)}
    calls, tokens = [], 0
    for msg in new:
        if not isinstance(msg, AIMessage):
            continue
        tokens += (msg.usage_metadata or {}).get("total_tokens", 0)
        for call in msg.tool_calls:
            result = results.get(call["id"])
            calls.append(
                {
                    "name": call["name"],
                    "args": call["args"],
                    "result": json.loads(result.content) if result else None,
                }
            )
    return TurnResult(reply_text(state), state["handed_off"], calls, tokens, seconds)
