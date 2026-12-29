import re

from pydantic import BaseModel, Field

from app import config
from app.db import queries
from app.rules.checks import (
    MAX_VERIFY_ATTEMPTS,
    Reason,
    check_can_try_verify,
    check_digits_given,
    typed_digits,
)
from app.tools.base import Conn, Session, ToolResult, ok, refused
from app.tools.handoff import create_handoff


class VerifyReceiver(BaseModel):
    """Check that the customer is the receiver of a shipment. They must give the waybill
    number and the last 4 digits of the mobile number on the shipment. Call this before
    sharing any shipment details or making any change."""

    waybill: str = Field(description="Waybill number as the customer gave it, e.g. TRK-10293")
    mobile_last4: str = Field(description="Last 4 digits of the receiver's mobile number")


def _is_agents_own_retry(session: Session, pair: str, digits: str) -> bool:
    """The same wrong pair again, though the customer hasn't sent it again since."""
    if not config.ENFORCE_RULES or session.customer_messages is None:
        return False
    failed_in = session.failed_pairs.get(pair)
    return failed_in is not None and (
        failed_in == session.turn or not typed_digits(digits, session.last_customer_message)
    )


def verify_receiver(conn: Conn, session: Session, waybill: str, mobile_last4: str) -> ToolResult:
    if reason := check_can_try_verify(session.failed_verifications):
        return ToolResult(
            refused(reason, "Too many failed tries. A human teammate is taking over this chat.")
        )

    canonical = queries.normalize_waybill(waybill)
    digits = re.sub(r"\D", "", mobile_last4)
    if canonical is None or len(digits) != 4:
        return ToolResult(
            refused(
                Reason.INVALID_INPUT,
                "Need a waybill like TRK-12345 and exactly 4 digits. Ask the customer again.",
            )
        )

    if canonical in session.verified_waybills:
        return ToolResult(ok(waybill=canonical, message="Already verified."))

    if reason := check_digits_given(digits, session.customer_messages):
        return ToolResult(
            refused(
                reason,
                "The customer hasn't given these 4 digits. Never guess them. Ask for the last 4 "
                "digits of the receiver's mobile number.",
            )
        )
    pair = f"{canonical}:{digits}"
    if _is_agents_own_retry(session, pair, digits):
        return ToolResult(
            refused(
                Reason.VERIFICATION_FAILED,
                "Already tried and it didn't match. Not counted again. Ask the customer to check "
                "the waybill and the digits.",
                tries_left=MAX_VERIFY_ATTEMPTS - session.failed_verifications,
            )
        )

    shipment = queries.get_shipment(conn, canonical)
    if shipment is None or not shipment["receiver_mobile"].endswith(digits):
        # Same answer for "no such waybill" and "wrong digits", so impostors learn nothing.
        failed = session.failed_verifications + 1
        updates = {
            "failed_verifications": failed,
            "failed_pairs": session.failed_pairs | {pair: session.turn},
        }
        left = max(MAX_VERIFY_ATTEMPTS - failed, 0)
        message = "The waybill and mobile digits do not match our records."
        if config.ENFORCE_RULES and left == 0:
            # Rule 1: after 3 failed tries, stop and hand off to a human.
            if not session.handed_off:
                create_handoff(conn, session, "verification failed 3 times", canonical)
            updates["handed_off"] = True
            message += " That was the last try: a human teammate is taking over this chat."
        return ToolResult(refused(Reason.VERIFICATION_FAILED, message, tries_left=left), updates)

    return ToolResult(
        ok(waybill=canonical, message="Verified. You can now share and change this shipment."),
        {"verified_waybills": [*session.verified_waybills, canonical]},
    )
