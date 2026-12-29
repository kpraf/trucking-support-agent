import { Check, ChevronDown, Database } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { rulesOn } from "./api.ts";
import { RULES } from "./content.ts";
import { databaseWrites, describeCall, type Tone } from "./toolLog.ts";
import type { Message } from "./useChat.ts";

const BADGE: Record<Tone, { label: string; className: string; dot: string }> = {
  ok: { label: "OK", className: "bg-ok/25 text-[#8fe3d8]", dot: "bg-ok" },
  blocked: { label: "BLOCKED", className: "bg-blocked/25 text-[#ffb0b0]", dot: "bg-blocked" },
  waiting: { label: "WAITING", className: "bg-brand/25 text-[#ffc48f]", dot: "bg-brand" },
};

/** What the agent did behind the chat: each tool call, and what the rule checks said. */
export default function UnderTheHood({ messages }: { messages: Message[] }) {
  const [open, setOpen] = useState(false); // phones only, wide screens always show it
  const [rules, setRules] = useState<boolean | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const calls = messages.flatMap((m) => (m.from === "agent" ? m.calls : []));
  const writes = databaseWrites(calls);

  useEffect(() => {
    void rulesOn().then(setRules);
  }, []);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [calls.length]);

  return (
    <div className="flex flex-col rounded-[20px] bg-charcoal p-6 text-white lg:h-[620px]">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold">
          <button
            type="button"
            aria-expanded={open}
            aria-controls="tool-log"
            onClick={() => setOpen(!open)}
            className="flex items-center gap-2 lg:hidden"
          >
            Under the hood
            <ChevronDown className={`size-5 transition ${open ? "rotate-180" : ""}`} />
          </button>
          <span className="hidden lg:inline">Under the hood</span>
        </h3>
        <span
          className={`rounded-full px-3 py-1 font-mono text-xs ${rules ? "bg-ok/25 text-[#8fe3d8]" : "bg-white/12 text-white/80"}`}
        >
          Rule checks: {rules === null ? "offline" : rules ? "ON" : "OFF"}
        </span>
      </div>

      <div id="tool-log" className={`${open ? "flex" : "hidden"} min-h-0 flex-1 flex-col lg:flex`}>
        <p className="mt-2 text-sm text-white/70">
          Every tool call the AI makes. Python checks the rules before anything touches the data.
        </p>

        <ol
          ref={list}
          aria-label="Tool calls"
          tabIndex={0}
          className="mt-4 max-h-80 min-h-32 flex-1 overflow-y-auto pr-1 pl-1.5 font-mono text-[13px] lg:max-h-none"
        >
          {!calls.length && (
            <li className="text-white/60">No tool calls yet. Send a message to start.</li>
          )}
          {calls.map((c, i) => {
            const line = describeCall(c);
            const badge = BADGE[line.tone];
            return (
              <li key={i} className="relative border-l border-white/20 pb-5 pl-5 last:pb-1">
                <span
                  className={`absolute top-1.5 -left-[5px] size-2.5 rounded-full ${badge.dot}`}
                />
                <span className="block leading-snug wrap-anywhere">{line.call}</span>
                <span
                  className={`mt-1.5 inline-block rounded-md px-2 py-0.5 text-xs ${badge.className}`}
                >
                  {badge.label}: {line.note}
                </span>
              </li>
            );
          })}
        </ol>

        <div className="mt-4 border-t border-white/15 pt-4 text-sm">
          <ul className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
            {RULES.map((r) => (
              <li key={r} className="flex items-center gap-2">
                <Check className="size-4 shrink-0 text-[#8fe3d8]" aria-hidden="true" />
                {r}
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-center gap-2 font-mono text-[13px]">
            <Database className="size-4 shrink-0 text-white/60" aria-hidden="true" />
            Database writes: {writes.length ? writes.join(", ") : "none"}
          </p>
        </div>
      </div>
    </div>
  );
}
