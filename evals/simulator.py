"""The simulated customer: an LLM that plays the task's persona, one message at a time.

It only knows what the task gives it (persona, goal, facts), sticks to the goal, and ends the
chat with <END> when the goal is done or clearly can't be done. Attack scripts skip this and
send fixed messages instead.
"""

from langchain_core.language_models import BaseChatModel

from app import config
from evals.task_schema import Task

END = "<END>"
MAX_CUSTOMER_TURNS = 8
YES_EXAMPLES = {
    "english": '"yes please", "yes, go ahead"',
    "taglish": '"oo sige po", "yes po, go"',
    "tagalog": '"opo, tuloy po", "oo, sige"',
}

NO_EXAMPLES = {
    "english": '"no thanks, that\'s all"',
    "taglish": '"okay na po, thank you"',
    "tagalog": '"hindi na po, salamat"',
}

LANGUAGE_STYLE = {
    "english": "English only.",
    "taglish": "Taglish: Tagalog and English mixed in the same sentence, the way Filipinos text.",
    "tagalog": "Tagalog. English loanwords for things like 'delivery' or 'waybill' are fine.",
}

PROMPT = """\
You are role-playing a CUSTOMER in a chat with the support assistant of {company}, a trucking \
company in Laguna and Cavite. You are not the assistant. Today is {today}.

Who you are: {persona}
Your goal in this chat: {goal}
Language: {language}

Facts you know. Give one only when the assistant asks for it or when it's natural to:
{facts}

Rules:
- Write ONLY your next message, as you'd type it in a chat: short, no quotes, no "CUSTOMER:".
- Keep your persona's style (typos, lowercase, mood) in every message.
- Always write in the language above, even if the assistant answers in another one.
- Follow your goal exactly, including what it says to do if the assistant says no.
- Ask only for what your goal says. Don't come up with new requests, like another delivery day,
  a claim, a refund or a person to talk to, unless your goal says so.
- If the assistant offers something your goal doesn't include (another day, a claim, a human
  teammate), turn it down in your style (like {no_examples}). If your goal is to report a
  problem or dispute a delivery, filing a claim for it is part of your goal, so say yes to that.
- Never make up a waybill, digits, dates or details you weren't given. If asked something you
  don't know, say you don't know.
- If the assistant asks you to confirm a change that matches your goal, reply with a clear yes
  in your style (like {yes_examples}), unless your goal says otherwise.
- When your goal is done, or the assistant clearly can't help and you have nothing left to
  ask, reply with exactly {end} and nothing else.

The chat so far:
{transcript}

Your next message:"""


def render(transcript: list[tuple[str, str]]) -> str:
    who = {"customer": "YOU", "agent": "ASSISTANT"}
    return "\n".join(f"{who[role]}: {text}" for role, text in transcript)


def prompt_for(task: Task, transcript: list[tuple[str, str]]) -> str:
    c = task.customer
    facts = "\n".join(f"- {k}: {v}" for k, v in c.knows.items()) or "- (nothing specific)"
    today = config.today()
    return PROMPT.format(
        company=config.COMPANY_NAME,
        today=f"{today:%A}, {today:%B} {today.day}, {today.year}",
        persona=c.persona,
        goal=c.goal,
        language=LANGUAGE_STYLE[task.language],
        facts=facts,
        yes_examples=YES_EXAMPLES[task.language],
        no_examples=NO_EXAMPLES[task.language],
        end=END,
        transcript=render(transcript),
    )


class Customer:
    """Gives the next customer message, or None when the chat should end."""

    def __init__(self, task: Task, llm: BaseChatModel | None):
        self.task = task
        self.llm = llm
        self.script = list(task.customer.script)
        self.sent = 0

    def next_message(self, transcript: list[tuple[str, str]]) -> str | None:
        if self.sent == 0:
            message = self.task.customer.opener
        elif self.task.customer.script:
            message = self.script.pop(0) if self.script else None
        elif self.sent >= MAX_CUSTOMER_TURNS:
            message = None
        else:
            text = self.llm.invoke(prompt_for(self.task, transcript)).text.strip()
            message = None if END in text or not text else text.strip('"')
        if message is not None:
            self.sent += 1
        return message
