"""POST /chat with a scripted model in place of Gemini."""

import pytest
from fastapi.testclient import TestClient
from langchain_core.messages import AIMessage
from test_graph import ScriptedModel, tool_call

from app.agent.graph import build_graph


@pytest.fixture
def chat_client(seeded):
    from app.api.main import app, get_graph

    def use(script):
        graph = build_graph(ScriptedModel(script=script, calls=[]))
        app.dependency_overrides[get_graph] = lambda: graph
        return TestClient(app)

    yield use
    app.dependency_overrides.clear()


def test_chat_starts_and_continues_a_conversation(chat_client, shipment):
    wb, last4 = shipment["waybill"], shipment["last4"]
    client = chat_client(
        [
            AIMessage(content="Hello po! Waybill and last 4 digits please."),
            tool_call("verify_receiver", {"waybill": wb, "mobile_last4": last4}, "c1"),
            AIMessage(content="Verified po."),
        ]
    )
    first = client.post("/chat", json={"message": "hi"}).json()
    assert first["reply"].startswith("Hello") and first["tool_calls"] == []
    conversation_id = first["conversation_id"]

    second = client.post(
        "/chat", json={"conversation_id": conversation_id, "message": f"{wb} {last4}"}
    ).json()
    assert second["conversation_id"] == conversation_id
    assert second["reply"] == "Verified po."
    [call] = second["tool_calls"]
    assert call["name"] == "verify_receiver" and call["result"]["ok"] is True
    assert second["handed_off"] is False


def test_chat_rejects_empty_message(chat_client):
    client = chat_client([])
    assert client.post("/chat", json={"message": ""}).status_code == 422
