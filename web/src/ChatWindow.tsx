import { MapPin, Package, RotateCcw, SendHorizontal, UserRound } from "lucide-react";
import { type FormEvent, type ReactNode, type RefObject, useEffect, useRef, useState } from "react";

import agent from "./assets/agent.svg";
import { QUICK_REPLIES } from "./content.ts";
import { statusCard, type StatusCard } from "./toolLog.ts";
import type { Chat } from "./useChat.ts";

const agentBubble = "w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-[#eef1f5] px-4 py-2.5";

function Delivery({ card }: { card: StatusCard }) {
  return (
    <div className="mt-2 w-full max-w-sm rounded-2xl border border-black/8 bg-white p-4 text-sm shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[13px] font-semibold">{card.waybill}</span>
        <span
          title={card.meaning}
          className="rounded-full bg-brand/12 px-2.5 py-1 text-xs font-semibold text-[#a64206]"
        >
          {card.status}
        </span>
      </div>
      <p className="mt-3 flex gap-2">
        <Package className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
        {card.item}
      </p>
      <p className="mt-1.5 flex gap-2">
        <MapPin className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
        {card.area}
      </p>
      {card.when && <p className="mt-3 border-t border-black/8 pt-3 font-semibold">{card.when}</p>}
    </div>
  );
}

function AgentRow({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-end gap-2.5">
      <img src={agent} alt="" className="size-8 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

type Props = { chat: Chat; inputRef: RefObject<HTMLInputElement | null> };

export default function ChatWindow({ chat, inputRef }: Props) {
  const { messages, busy, handedOff, send, retry, reset } = chat;
  const [draft, setDraft] = useState("");
  const list = useRef<HTMLDivElement>(null);

  // Scroll only the message list, never the page.
  useEffect(() => {
    if (messages.length || busy) {
      list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
    }
  }, [messages, busy]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || !draft.trim()) return;
    send(draft);
    setDraft("");
  }

  return (
    <div className="flex h-[620px] flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_12px_40px_-16px_rgba(22,24,29,0.25)]">
      <div className="flex items-center gap-3 border-b border-black/8 px-6 py-4">
        <img src={agent} alt="" className="size-11 shrink-0" />
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 leading-tight font-bold">
            <span className="truncate">
              Southlane <span className="hidden sm:inline">Trucking </span>Support
            </span>
            <span className="rounded-md bg-charcoal px-1.5 py-0.5 text-[11px] text-white">AI</span>
          </h3>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <span className="size-2 rounded-full bg-ok" />
            Online
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            reset();
            inputRef.current?.focus({ preventScroll: true });
          }}
          disabled={!messages.length}
          className="ml-auto flex shrink-0 items-center gap-1.5 rounded-full p-2 text-sm font-semibold text-muted sm:px-3 transition hover:bg-black/5 disabled:invisible"
        >
          <RotateCcw className="size-4" />
          <span className="sr-only sm:not-sr-only">New chat</span>
        </button>
      </div>

      <div
        ref={list}
        role="log"
        aria-label="Chat messages"
        aria-busy={busy}
        tabIndex={0}
        className="flex-1 space-y-3 overflow-y-auto p-6 text-[15px] leading-relaxed"
      >
        <AgentRow>
          <p className={agentBubble}>
            Hello po! Ako ang AI support ng Southlane Trucking. Ano po ang maitutulong ko sa
            delivery ninyo? You can also chat in English.
          </p>
        </AgentRow>
        {messages.map((m) => {
          if (m.from === "customer") {
            return (
              <p
                key={m.id}
                className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand-deep px-4 py-2.5 wrap-anywhere whitespace-pre-wrap text-white"
              >
                {m.text}
              </p>
            );
          }
          if (m.from === "error") {
            return (
              <div key={m.id} className="w-fit max-w-[85%] rounded-2xl bg-blocked/10 px-4 py-3">
                <p>
                  Pasensya na po, hindi makasagot ang AI support ngayon. This demo runs on a free
                  daily AI limit, so it may be used up for today.
                </p>
                <button
                  type="button"
                  onClick={() => retry(m.retry)}
                  className="mt-1 font-semibold text-[#a82c2c] underline underline-offset-4"
                >
                  Try again
                </button>
              </div>
            );
          }
          const card = statusCard(m.calls);
          return (
            <AgentRow key={m.id}>
              <p className={`${agentBubble} wrap-anywhere whitespace-pre-wrap`}>{m.text}</p>
              {card && <Delivery card={card} />}
            </AgentRow>
          );
        })}
        {busy && (
          <AgentRow>
            <p className={`${agentBubble} typing flex gap-1 py-4`}>
              <span className="sr-only">Typing a reply</span>
              {[0, 1, 2].map((i) => (
                <span key={i} className="size-2 rounded-full bg-muted" />
              ))}
            </p>
          </AgentRow>
        )}
        {handedOff && !busy && (
          <p className="flex items-center gap-2 rounded-xl bg-ok/12 px-4 py-3 text-sm font-medium text-[#1b665d]">
            <UserRound className="size-4 shrink-0" aria-hidden="true" />
            Naipasa na sa staff ang usapan. In this demo, no one will actually reply.
          </p>
        )}
      </div>

      <div className="border-t border-black/8 px-6 pt-4 pb-6">
        <div className="mb-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {QUICK_REPLIES.map((q) => (
            <button
              key={q.label}
              type="button"
              disabled={busy}
              onClick={() => send(q.text)}
              className="shrink-0 rounded-full border border-black/15 px-3.5 py-1.5 text-sm font-medium transition hover:border-brand hover:bg-brand/8 disabled:opacity-50"
            >
              {q.label}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="flex gap-2">
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={2000}
            aria-label="Your message"
            placeholder="Type a message..."
            autoComplete="off"
            className="h-12 min-w-0 flex-1 rounded-full bg-[#eef1f5] px-5 text-base placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            aria-label="Send"
            className="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-white transition hover:brightness-110 disabled:opacity-40"
          >
            <SendHorizontal className="size-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
