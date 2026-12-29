import assert from "node:assert/strict";
import { test } from "node:test";

import { databaseWrites, describeCall, statusCard } from "./toolLog.ts";

const args = { waybill: "TRK-10006", mobile_last4: "0000" };

test("a wrong number is blocked and shows the tries left", () => {
  const result = { ok: false, reason: "VERIFICATION_FAILED", tries_left: 1 };
  assert.deepEqual(describeCall({ name: "verify_receiver", args, result }), {
    call: "verify_receiver(TRK-10006, 0000)",
    tone: "blocked",
    note: "no match, 1 try left",
  });
});

test("a proposed change is waiting, not blocked", () => {
  const line = describeCall({
    name: "open_claim",
    args: { waybill: "TRK-10006", claim_type: "damaged", description: "basag yung salamin" },
    result: { ok: false, reason: "CONFIRMATION_REQUIRED" },
  });
  assert.equal(line.call, "open_claim(TRK-10006, damaged)");
  assert.equal(line.tone, "waiting");
});

test("the waybill comes first, whatever order the model used", () => {
  const swapped = { new_date: "2027-01-02", waybill: "TRK-10006" };
  const line = describeCall({ name: "reschedule_delivery", args: swapped, result: { ok: true } });
  assert.equal(line.call, "reschedule_delivery(TRK-10006, 2027-01-02)");
});

test("unknown reasons and missing results still show as refused", () => {
  assert.equal(
    describeCall({ name: "x", args: {}, result: { ok: false, reason: "NEW" } }).note,
    "refused",
  );
  assert.equal(describeCall({ name: "x", args: {}, result: null }).tone, "blocked");
});

test("only saved changes count as database writes", () => {
  const ok = { ok: true };
  assert.deepEqual(
    databaseWrites([
      { name: "verify_receiver", args, result: ok },
      { name: "reschedule_delivery", args, result: { ok: false, reason: "CONFIRMATION_REQUIRED" } },
      { name: "reschedule_delivery", args, result: ok },
      { name: "open_claim", args, result: ok },
      {
        name: "handoff_to_human",
        args,
        result: { ok: true, message: "Already passed to a teammate." },
      },
    ]),
    ["reschedule", "claim", "handoff"],
  );
  const locked = { ok: false, reason: "VERIFICATION_FAILED", tries_left: 0 };
  assert.deepEqual(databaseWrites([{ name: "verify_receiver", args, result: locked }]), [
    "handoff",
  ]);
});

test("the status card uses the last lookup that worked", () => {
  const base = {
    ok: true,
    waybill: "TRK-10006",
    status: "at_hub",
    item: "water containers, 20 pcs",
  };
  const result = {
    ...base,
    delivery_area: "Brgy. Santa Monica, San Pablo, Laguna",
    scheduled_date: "Tue, Dec 29, 2026",
  };
  const card = statusCard([
    { name: "get_shipment_status", args, result },
    { name: "get_shipment_status", args, result: { ok: false } },
  ]);
  assert.equal(card?.status, "At hub");
  assert.equal(card?.when, "Scheduled: Tue, Dec 29, 2026");
  assert.equal(statusCard([]), null);
});
