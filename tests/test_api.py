"""API tests against the test database (see conftest.py)."""

import pytest
from fastapi.testclient import TestClient


@pytest.fixture(scope="module")
def client(seeded):
    from app.api.main import app

    return TestClient(app)


def test_health(client):
    body = client.get("/health").json()
    assert body["status"] == "ok" and body["rules_on"] is True


def test_the_waybill_shown_on_the_website_works_on_any_day():
    """web/src/content.ts tells visitors to try TRK-10006 with 6548."""
    from datetime import date

    from app.db.seed import generate

    for today in (date(2026, 12, 2), date(2026, 12, 29), date(2027, 3, 15)):
        data = generate(today, 42)
        s = next(s for s in data.shipments if s["waybill"] == "TRK-10006")
        receiver = next(r for r in data.receivers if r["id"] == s["receiver_id"])
        assert receiver["mobile"].endswith("6548") and s["status"] == "at_hub"
        assert s["reschedule_count"] < 2  # so visitors can try a reschedule too


def test_get_shipment(client, seeded):
    expected = seeded.shipments[0]
    res = client.get(f"/dev/shipments/{expected['waybill'].lower().replace('-', '')}")
    assert res.status_code == 200
    body = res.json()
    assert body["waybill"] == expected["waybill"]
    assert body["status"] == expected["status"]
    assert body["events"][-1]["status"] == expected["status"]
    assert body["events"][0]["occurred_at"].endswith("+08:00")


def test_unknown_waybill(client, seeded):
    assert client.get("/dev/shipments/TRK-99999").status_code == 404


def test_bad_waybill(client, seeded):
    assert client.get("/dev/shipments/hello").status_code == 422
