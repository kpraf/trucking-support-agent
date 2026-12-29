import type { ToolCall } from "./api.ts";

export type Tone = "ok" | "blocked" | "waiting";
export type LogLine = { call: string; tone: Tone; note: string };

const BLOCKED: Record<string, string> = {
  NOT_VERIFIED: "not verified yet",
  LOCKED_OUT: "too many wrong tries",
  DIGITS_NOT_GIVEN: "customer hasn't given the digits",
  INVALID_INPUT: "wrong format",
  BAD_ARGUMENTS: "missing details",
  NOT_FOUND: "no such shipment",
  STATUS_NOT_ALLOWED: "not allowed in this status",
  RESCHEDULE_LIMIT: "already moved twice",
  DATE_NOT_ALLOWED: "date not allowed",
  CLAIM_TYPE_NOT_ALLOWED: "claim doesn't fit the status",
  CLAIM_WINDOW_CLOSED: "past the 7-day window",
  CLAIM_ALREADY_OPEN: "claim already open",
  CUSTOMER_DECLINED: "customer said no",
};

const DONE: Record<string, string> = {
  verify_receiver: "verified",
  get_shipment_status: "address masked",
  list_reschedule_slots: "allowed dates only",
  reschedule_delivery: "saved after a yes",
  open_claim: "filed after a yes",
  handoff_to_human: "passed to staff",
};

const HIDDEN_ARGS = new Set(["description", "reason"]); // long free text

/** One tool call as a line in the "Under the hood" log. */
export function describeCall({ name, args, result }: ToolCall): LogLine {
  const { waybill = "", ...others } = args; // the model sends arguments in any order
  const shown = Object.entries({ waybill, ...others })
    .filter(([key, value]) => !HIDDEN_ARGS.has(key) && value !== "")
    .map(([, value]) => String(value));
  const call = `${name}(${shown.join(", ")})`;
  if (result?.ok) return { call, tone: "ok", note: DONE[name] ?? "done" };

  const reason = String(result?.reason ?? "");
  if (reason === "CONFIRMATION_REQUIRED") {
    return { call, tone: "waiting", note: "nothing saved, needs a yes" };
  }
  if (reason === "VERIFICATION_FAILED") {
    const left = Number(result?.tries_left ?? 0);
    return {
      call,
      tone: "blocked",
      note: `no match, ${left} ${left === 1 ? "try" : "tries"} left`,
    };
  }
  return { call, tone: "blocked", note: BLOCKED[reason] ?? "refused" };
}

const WRITES: Record<string, string> = {
  reschedule_delivery: "reschedule",
  open_claim: "claim",
  handoff_to_human: "handoff",
};

/** What this chat has written to the database so far. */
export function databaseWrites(calls: ToolCall[]): string[] {
  const writes: string[] = [];
  for (const { name, result } of calls) {
    if (result?.ok && WRITES[name]) {
      const repeated = String(result.message ?? "").startsWith("Already passed");
      if (!repeated) writes.push(WRITES[name]);
      if (name === "open_claim") writes.push("handoff"); // a claim also goes to a teammate
    }
    // the third wrong try hands the chat to a person
    if (
      name === "verify_receiver" &&
      result?.reason === "VERIFICATION_FAILED" &&
      result.tries_left === 0
    ) {
      writes.push("handoff");
    }
  }
  return writes;
}

export type StatusCard = {
  waybill: string;
  status: string;
  meaning: string;
  item: string;
  area: string;
  when: string | null;
};

const STATUS_LABELS: Record<string, string> = {
  booked: "Booked",
  picked_up: "Picked up",
  at_hub: "At hub",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  failed_attempt: "Delivery attempted",
  on_hold: "On hold",
  returned_to_shipper: "Returned to shipper",
};

/** The delivery details card, from the last status lookup in a turn. */
export function statusCard(calls: ToolCall[]): StatusCard | null {
  const r = calls.findLast((c) => c.name === "get_shipment_status" && c.result?.ok)?.result;
  if (!r) return null;
  const when = r.delivered_at
    ? `Delivered: ${r.delivered_at}`
    : r.scheduled_date
      ? `Scheduled: ${r.scheduled_date}`
      : null;
  return {
    waybill: String(r.waybill),
    status: STATUS_LABELS[String(r.status)] ?? String(r.status),
    meaning: String(r.status_meaning ?? ""),
    item: String(r.item),
    area: String(r.delivery_area),
    when: r.status === "returned_to_shipper" ? null : when,
  };
}
