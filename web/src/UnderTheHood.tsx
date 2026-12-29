import { Check, Database } from "lucide-react";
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

/** What the agent did behind the chat: each tool call, and what the rule checks said.
 *  Everything comes from the messages, so turning this off and on loses nothing. */
export default function UnderTheHood({ messages }: { messages: Message[] }) {
  const [rules, setRules] = useState<boolean | null>();
  const end = useRef<HTMLLIElement>(null);
  const calls = messages.flatMap((m) => (m.from === "agent" ? m.calls : []));
  const writes = databaseWrites(calls);

  useEffect(() => {
    void rulesOn().then(setRules);
  }, []);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [calls.length]);

  return (
    <section
      aria-label="Under the hood"
      tabIndex={0}
      className="chat-in flex h-[42%] shrink-0 flex-col overflow-y-auto overscroll-contain bg-charcoal p-4 text-white outline-offset-[-3px] md:absolute md:inset-y-0 md:right-full md:mr-3 md:h-auto md:w-[min(400px,100vw-452px)] md:rounded-3xl md:p-5 md:shadow-[0_24px_70px_-16px_rgba(22,24,29,0.45)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <h3 className="font-bold">Under the hood</h3>
        <span
          className={`rounded-full px-2.5 py-1 font-mono text-xs ${rules ? "bg-ok/25 text-[#8fe3d8]" : "bg-white/12 text-white/80"}`}
        >
          Rule checks:{" "}
          {rules === undefined ? "..." : rules === null ? "offline" : rules ? "ON" : "OFF"}
        </span>
      </div>
      <p className="mt-2 text-sm text-white/70">
        Every tool call the AI makes. Python checks the rules before anything touches the data.
      </p>

      <ol
        aria-label="Tool calls"
        className="mt-4 shrink-0 pl-1.5 font-mono text-[13px] md:min-h-24 md:flex-1 md:shrink md:overflow-y-auto"
      >
        {!calls.length && (
          <li className="text-white/60">No tool calls yet. Send a message to start.</li>
        )}
        {calls.map((c, i) => {
          const line = describeCall(c);
          const badge = BADGE[line.tone];
          return (
            <li
              key={i}
              ref={i === calls.length - 1 ? end : null}
              className="relative border-l border-white/20 pb-5 pl-5 last:pb-1"
            >
              <span className={`absolute top-1.5 -left-[5px] size-2.5 rounded-full ${badge.dot}`} />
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
        <p className="flex items-center gap-2 font-mono text-[13px]">
          <Database className="size-4 shrink-0 text-white/60" aria-hidden="true" />
          Database writes: {writes.length ? writes.join(", ") : "none"}
        </p>
        <ul className="mt-3 space-y-1.5">
          {RULES.map((r) => (
            <li key={r} className="flex items-center gap-2">
              <Check className="size-4 shrink-0 text-[#8fe3d8]" aria-hidden="true" />
              {r}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
