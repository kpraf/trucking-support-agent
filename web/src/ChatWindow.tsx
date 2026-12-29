import { MapPin, Package, SendHorizontal, SquarePen, UserRound, X } from "lucide-react";
import {
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";

import agent from "./assets/agent.svg";
import { DEMO, QUICK_REPLIES, START_REPLIES } from "./content.ts";
import { statusCard, type StatusCard } from "./toolLog.ts";
import type { Chat } from "./useChat.ts";

const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });

const bubble = "w-fit max-w-full rounded-[20px] px-3.5 py-2 wrap-anywhere whitespace-pre-wrap";
const meta = "mt-1 text-xs text-muted";

function Delivery({ card }: { card: StatusCard }) {
  return (
    <div className="w-full rounded-[20px] rounded-l-md border border-black/10 bg-white p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold">{card.waybill}</span>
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

/** One turn from the agent: its bubbles stacked close together, with one avatar at the bottom. */
function AgentGroup({ children, at }: { children: ReactNode; at?: number }) {
  return (
    <div className="chat-in pr-8">
      <p className="mb-1 ml-12 text-xs text-muted">Southlane AI</p>
      <div className="flex items-end gap-2">
        <img src={agent} alt="" className="size-7 shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">{children}</div>
      </div>
      {at && <p className={`${meta} ml-12`}>{time.format(at)}</p>}
    </div>
  );
}

/** Splits a reply at its blank lines, so it reads as a few short messages and not one block. */
function AgentBubbles({ text, more }: { text: string; more: boolean }) {
  const parts = text.split(/\n\s*\n/).filter((p) => p.trim());
  return parts.map((part, i) => (
    <p
      key={i}
      className={`${bubble} bg-[#eef1f5] ${i ? "rounded-tl-md" : ""} ${more || i < parts.length - 1 ? "rounded-bl-md" : ""}`}
    >
      {part.trim()}
    </p>
  ));
}

type Props = {
  chat: Chat;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  phone: boolean;
  onClose: () => void;
  hood: boolean;
  onHood: (on: boolean) => void;
  /** The "Under the hood" panel: beside the window, or under the messages on phones. */
  children: ReactNode;
};

export default function ChatWindow(props: Props) {
  const { chat, inputRef, phone, onClose, hood, onHood, children } = props;
  const { messages, busy, handedOff, send, retry, reset } = chat;
  const [draft, setDraft] = useState("");
  const list = useRef<HTMLDivElement>(null);

  const last = messages.at(-1);
  const lastSent = messages.findLast((m) => m.from === "customer");
  const replies = messages.length ? QUICK_REPLIES : START_REPLIES;

  // The list is laid out from the bottom up, so 0 is the newest message.
  useEffect(() => {
    list.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [messages, busy]);

  // The button that was pressed disappears, so move focus on. Phones would pop up the keyboard.
  function refocus() {
    (phone ? list : inputRef).current?.focus({ preventScroll: true });
  }

  function submit(e?: FormEvent) {
    e?.preventDefault();
    if (busy || !draft.trim()) return;
    send(draft);
    setDraft("");
  }

  function onKey(e: KeyboardEvent) {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    submit();
  }

  return (
    <>
      <div className="flex items-center gap-2.5 border-b border-black/8 py-3 pr-2 pl-4">
        <span className="relative shrink-0">
          <img src={agent} alt="" className="size-10" />
          <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-white bg-ok" />
        </span>
        <div className="min-w-0">
          <h2 className="flex items-center gap-1.5 leading-tight font-bold">
            <span className="truncate">Southlane Support</span>
            <span className="rounded-md bg-charcoal px-1.5 py-0.5 text-[11px] leading-none text-white">
              AI
            </span>
          </h2>
          <p className="text-[13px] text-muted">{busy ? "Typing..." : "Online 24/7"}</p>
        </div>
        <div className="ml-auto flex shrink-0 items-center">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                reset();
                refocus();
              }}
              title="New chat"
              className="flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold text-muted transition hover:bg-black/5"
            >
              <SquarePen className="size-4.5" aria-hidden="true" />
              <span className="max-[430px]:sr-only">New chat</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close the chat"
            className="grid size-11 place-items-center rounded-full text-muted transition hover:bg-black/5"
          >
            <X className="size-5" />
          </button>
        </div>
      </div>

      <div
        ref={list}
        tabIndex={0}
        role="region"
        aria-label="Conversation"
        className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain outline-offset-[-3px]"
      >
        <div className="mb-auto px-4 py-4 text-[15px] leading-normal">
          <p className="mx-auto mb-5 max-w-72 text-center text-xs leading-relaxed text-muted">
            Demo of a fictional company. All data is fake. Try waybill{" "}
            <b className="font-semibold text-ink">{DEMO.waybill}</b> with last 4 digits{" "}
            <b className="font-semibold text-ink">{DEMO.last4}</b>.
          </p>

          <div role="log" aria-label="Chat messages" aria-busy={busy} className="space-y-4">
            <AgentGroup>
              <AgentBubbles
                more={false}
                text={
                  "Hello po! Ako ang AI support ng Southlane Trucking.\n\nAno ang maitutulong ko sa delivery ninyo? You can also chat in English."
                }
              />
            </AgentGroup>

            {messages.map((m, i) => {
              if (m.from === "customer") {
                const status = m !== lastSent ? "" : busy ? "Sent" : last !== m ? "Seen" : "";
                const joinsNext = messages[i + 1]?.from === "customer";
                const joinsPrevious = messages[i - 1]?.from === "customer";
                return (
                  <div
                    key={m.id}
                    className={`chat-in flex flex-col items-end pl-14 ${joinsPrevious ? "-mt-3.5" : ""}`}
                  >
                    <p
                      className={`${bubble} bg-brand-deep text-white ${joinsPrevious ? "rounded-tr-md" : ""} ${joinsNext ? "rounded-br-md" : ""}`}
                    >
                      {m.text}
                    </p>
                    {!joinsNext && (
                      <p className={meta}>
                        {time.format(m.at)}
                        {status && last?.from !== "error" && ` · ${status}`}
                      </p>
                    )}
                  </div>
                );
              }
              if (m.from === "error") {
                return (
                  <AgentGroup key={m.id}>
                    <div className={`${bubble} bg-blocked/10`}>
                      <p>
                        Pasensya na po, hindi makasagot ang AI support ngayon. This demo runs on a
                        free daily AI limit, so it may be used up for today.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          retry(m.retry);
                          refocus();
                        }}
                        className="py-1.5 font-semibold text-[#a82c2c] underline underline-offset-4"
                      >
                        Try again
                      </button>
                    </div>
                  </AgentGroup>
                );
              }
              const card = statusCard(m.calls);
              return (
                <AgentGroup key={m.id} at={m.at}>
                  <AgentBubbles text={m.text} more={Boolean(card)} />
                  {card && <Delivery card={card} />}
                </AgentGroup>
              );
            })}

            {busy && (
              <AgentGroup>
                <p className={`${bubble} typing flex gap-1 bg-[#eef1f5] py-3.5`}>
                  <span className="sr-only">Typing a reply</span>
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="size-2 rounded-full bg-muted" />
                  ))}
                </p>
              </AgentGroup>
            )}

            {handedOff && !busy && (
              <p className="chat-in mx-auto flex w-fit max-w-80 items-start gap-2 rounded-2xl bg-ok/12 px-4 py-2.5 text-[13px] leading-snug font-medium text-[#1b665d]">
                <UserRound className="mt-px size-4 shrink-0" aria-hidden="true" />
                Naipasa na sa staff ang usapan. In this demo, no one will actually reply.
              </p>
            )}
          </div>

          {!busy && last?.from !== "error" && (
            <div
              role="group"
              aria-label="Quick replies"
              className="mt-4 flex flex-wrap justify-end gap-1.5"
            >
              {replies.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => {
                    send(q.text);
                    refocus();
                  }}
                  className="min-h-9 rounded-full border-[1.5px] border-brand-deep px-3 py-1.5 text-[13px] font-semibold text-brand-deep transition hover:bg-brand-deep hover:text-white"
                >
                  {q.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {children}

      <div className="border-t border-black/8 px-3 pt-3 pb-[max(4px,env(safe-area-inset-bottom))]">
        <form
          onSubmit={submit}
          className="flex items-end rounded-3xl bg-[#eef1f5] p-1 outline-brand has-[textarea:focus-visible]:outline-2"
        >
          <textarea
            ref={inputRef}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKey}
            maxLength={2000}
            aria-label="Your message"
            placeholder="Type a message..."
            autoComplete="off"
            enterKeyHint="send"
            className="field-sizing-content max-h-28 min-h-10 min-w-0 flex-1 resize-none bg-transparent px-3.5 py-2 text-base leading-6 outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            aria-label="Send"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-white transition hover:brightness-110 disabled:bg-black/10 disabled:text-muted"
          >
            <SendHorizontal className="size-5" />
          </button>
        </form>
        <button
          type="button"
          role="switch"
          aria-checked={hood}
          onClick={() => onHood(!hood)}
          className="group mx-auto mt-1 flex h-10 items-center gap-2.5 rounded-full px-3 text-[13px] font-semibold text-muted transition hover:text-ink"
        >
          Under the hood
          <span className="h-5.5 w-10 rounded-full bg-[#7d8694] p-0.5 transition group-aria-checked:bg-ok">
            <span className="block size-4.5 rounded-full bg-white transition group-aria-checked:translate-x-4.5" />
          </span>
          <span className="w-6 text-left">{hood ? "On" : "Off"}</span>
        </button>
      </div>
    </>
  );
}
