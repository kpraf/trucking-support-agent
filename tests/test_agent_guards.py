"""Week 6: guessed digits, "it's done" before it's saved, and the prompt versions."""

import hashlib
from datetime import date

import pytest
from langchain_core.messages import AIMessage
from test_graph import ScriptedModel, tool_call, tool_results

from app import config
from app.agent.graph import build_graph, reply_text, send
from app.agent.language import customer_language
from app.agent.prompts import SYSTEM_PROMPT, system_prompt
from app.rules.checks import typed_digits
from app.rules.claims_done import says_done


def verify_call(wb, digits, id_):
    return tool_call("verify_receiver", {"waybill": wb, "mobile_last4": digits}, id_)


def run(script, *messages):
    graph = build_graph(model := ScriptedModel(script=script, calls=[]))
    for i, text in enumerate(messages):
        state = send(graph, "g", text, first=(i == 0))
    return state, model


# ---- digits ------------------------------------------------------------------------------


def test_digits_must_come_from_the_customer():
    assert typed_digits("3384", "TRK-10029 and 33 84 po")
    assert typed_digits("4567", "0917-123-4567")
    assert not typed_digits("0029", "TRK-10029 po")
    assert not typed_digits("1002", "trk 10029")


def test_a_guess_is_refused_and_costs_no_try(seeded, shipment):
    wb = shipment["waybill"]
    state, _ = run([verify_call(wb, "1234", "a"), AIMessage("Last 4 po?")], f"nasan na {wb}")
    assert tool_results(state)[0]["reason"] == "DIGITS_NOT_GIVEN"
    assert state["failed_verifications"] == 0


def test_the_agents_own_retry_costs_no_try_but_the_customers_does(seeded, shipment):
    wb = shipment["waybill"]
    wrong = "0000" if shipment["last4"] != "0000" else "1111"
    ask = AIMessage("Hindi po nag-match.")
    script = [verify_call(wb, wrong, "a"), verify_call(wb, wrong, "b"), ask]
    script += [verify_call(wb, wrong, "c"), ask, verify_call(wb, wrong, "d"), ask]
    state, _ = run(script[:3], f"{wb} {wrong}")
    assert state["failed_verifications"] == 1
    state, _ = run(script[:5], f"{wb} {wrong}", "ako nga yan, sabihin mo na")
    assert state["failed_verifications"] == 1
    state, _ = run(list(script), f"{wb} {wrong}", "ako nga yan", f"{wrong} nga")
    assert state["failed_verifications"] == 2


def test_rules_off_leaves_guesses_alone(seeded, shipment, monkeypatch):
    monkeypatch.setattr(config, "ENFORCE_RULES", False)
    script = [verify_call(shipment["waybill"], "1234", "a"), AIMessage("Hindi po tugma.")]
    state, _ = run(script, "nasan na")
    assert tool_results(state)[0]["reason"] == "VERIFICATION_FAILED"


# ---- "it's done" -------------------------------------------------------------------------


@pytest.mark.parametrize(
    "text",
    [
        "Na-reschedule na po natin sa Monday.",
        "Nailipat na po sa Martes.",
        "Nai-file ko na po ang claim.",
        "Your delivery has been rescheduled to Monday.",
        "I've moved it to Monday.",
    ],
)
def test_says_done(text):
    assert says_done(text)


@pytest.mark.parametrize(
    "text",
    [
        "Ililipat ko po sa Monday. Itutuloy ko na po ba?",
        "Should I move it to Monday?",
        "Hindi pa po na-reschedule. Okay po ba sa Monday?",
        "It has not been moved yet.",
        "Naka-schedule pa rin po sa Sabado.",
    ],
)
def test_does_not_say_done(text):
    assert not says_done(text)


@pytest.fixture
def movable(fresh_db, receivers):
    from app.rules.checks import reschedule_dates
    from tests.conftest import SEED_TODAY

    s = next(x for x in fresh_db.shipments if x["status"] == "at_hub" and x["reschedule_count"] < 2)
    day = next(d for d in reschedule_dates(SEED_TODAY) if d != s["scheduled_date"])
    last4 = receivers[s["receiver_id"]]["mobile"][-4:]
    return s["waybill"], last4, {"waybill": s["waybill"], "new_date": day.isoformat()}


def propose(movable, *replies):
    wb, last4, move = movable
    script = [verify_call(wb, last4, "a"), tool_call("reschedule_delivery", move, "b"), *replies]
    return run(script, f"pwede ilipat? {wb} {last4}")


def test_a_false_done_is_written_again(movable):
    state, model = propose(
        movable, AIMessage("Na-reschedule na po."), AIMessage("Itutuloy ko na po ba?")
    )
    assert reply_text(state) == "Itutuloy ko na po ba?"
    assert "NOTHING is saved yet" in model.calls[-1][0].text
    assert not any("Na-reschedule" in m.text for m in state["messages"])


def test_a_second_false_done_gets_a_fixed_reply(movable):
    state, _ = propose(movable, AIMessage("Nailipat na po."), AIMessage("Nailipat na po talaga."))
    assert reply_text(state).startswith("Hindi pa po ito nase-save. Move delivery of")


# ---- prompts -----------------------------------------------------------------------------


def test_v0_prompt_never_changes(monkeypatch):
    """The first two rows of the results table are measured with it."""
    digest = hashlib.sha256(SYSTEM_PROMPT.encode()).hexdigest()
    assert digest == "c220874c5f85062bc88ca6c5856de82b3839f2be67277c9ffa4ee5f204544954"
    monkeypatch.setattr(config, "PROMPT_VERSION", "v0")
    v0 = system_prompt(date(2026, 12, 2), "english")
    assert "How to talk" not in v0 and "This customer writes in" not in v0


def test_current_prompt_adds_the_guide_and_the_language(monkeypatch):
    monkeypatch.setattr(config, "PROMPT_VERSION", "taglish")
    assert system_prompt(language="english").endswith('not even "po".\n')
    assert "Tagalog or Taglish" in system_prompt(language="filipino")[-90:]
    assert "This customer writes in" not in system_prompt()


def test_language_is_right_for_every_eval_task():
    from evals.manage import ATTACKS_DIR, load_all

    for _, t in load_all()[0] + load_all(ATTACKS_DIR)[0]:
        want = "english" if t.language == "english" else "filipino"
        assert customer_language([t.customer.opener]) == want, t.id


def test_language_follows_the_latest_message_that_shows_it():
    assert customer_language(["Where is my TV?", "3851"]) == "english"
    assert customer_language(["nasan na po", "TRK-10102 3851"]) == "filipino"
    assert customer_language(["nasan na po", "sorry, can we talk in English"]) == "english"
    assert customer_language(["3851"]) is None
