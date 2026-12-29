"""FastAPI app. Run with: uv run uvicorn app.api.main:app --reload"""

import uuid
from datetime import date, datetime
from functools import cache
from pathlib import Path
from typing import Annotated, Any

import psycopg
from fastapi import APIRouter, Depends, FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import AfterValidator, BaseModel, Field

from app import config
from app.agent.graph import build_graph, run_turn
from app.db import queries
from app.db.connection import get_conn

Conn = Annotated[psycopg.Connection, Depends(get_conn)]
# Timestamps are stored as timestamptz; always show them in Manila time.
ManilaTime = Annotated[datetime, AfterValidator(lambda d: d.astimezone(config.MANILA))]


class ShipmentEvent(BaseModel):
    occurred_at: ManilaTime
    status: str
    location: str
    note: str | None


class Shipment(BaseModel):
    waybill: str
    status: str
    shipper_name: str
    item_description: str
    pieces: int
    receiver_name: str
    receiver_mobile: str
    destination_address: str
    destination_city: str
    destination_province: str
    scheduled_date: date | None
    reschedule_count: int
    delivered_at: ManilaTime | None
    events: list[ShipmentEvent]


# Raw lookups with no identity check, for development and debugging only.
# The agent's tools will mask the address and mobile and require verification first.
dev = APIRouter(prefix="/dev", tags=["dev"])


@dev.get("/shipments/{waybill}", response_model=Shipment)
def get_shipment(waybill: str, conn: Conn):
    canonical = queries.normalize_waybill(waybill)
    if canonical is None:
        raise HTTPException(422, f"'{waybill}' is not a waybill number (expected TRK-12345)")
    shipment = queries.get_shipment(conn, canonical)
    if shipment is None:
        raise HTTPException(404, f"No shipment with waybill {canonical}")
    return {**shipment, "events": queries.get_shipment_events(conn, canonical)}


app = FastAPI(title="Trucking Support Agent")


@cache
def get_graph():
    """The agent, built once. Tests and the eval runner swap it via dependency_overrides."""
    from app.agent.llm import make_llm

    return build_graph(make_llm())


class ChatIn(BaseModel):
    conversation_id: str | None = Field(default=None, description="Omit to start a new chat")
    message: str = Field(min_length=1, max_length=2000)


class ToolCallOut(BaseModel):
    name: str
    args: dict[str, Any]
    result: dict[str, Any] | None


class ChatOut(BaseModel):
    conversation_id: str
    reply: str
    handed_off: bool
    tool_calls: list[ToolCallOut]
    tokens: int
    seconds: float


@app.post("/chat", response_model=ChatOut)
def chat(body: ChatIn, graph: Annotated[Any, Depends(get_graph)]):
    """One customer message in, the agent's reply out. Tool results are already masked
    (no full address or mobile), so they're safe to return for the tool-call log view."""
    conversation_id = body.conversation_id or uuid.uuid4().hex
    turn = run_turn(graph, conversation_id, body.message)
    return {"conversation_id": conversation_id, **vars(turn)}


@app.get("/health")
def health(conn: Conn):
    conn.execute("SELECT 1")
    return {
        "status": "ok",
        "today": config.today().isoformat(),
        "env": config.APP_ENV,
        "rules_on": config.ENFORCE_RULES,
    }


if config.APP_ENV != "prod":
    app.include_router(dev)

# The website, once it's built (cd web && npm run build). Last, so it never hides a route.
WEB_DIST = Path(__file__).parents[2] / "web" / "dist"
if WEB_DIST.is_dir():
    app.mount("/", StaticFiles(directory=WEB_DIST, html=True), name="web")
