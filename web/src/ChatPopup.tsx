import { ChevronDown } from "lucide-react";
import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";

import agent from "./assets/agent.svg";
import ChatWindow from "./ChatWindow.tsx";
import UnderTheHood from "./UnderTheHood.tsx";
import type { Chat } from "./useChat.ts";

const small = window.matchMedia("(width < 48rem)"); // Tailwind's md

/** True where the chat fills the screen instead of floating over the page. */
export function usePhone() {
  return useSyncExternalStore(
    (changed) => {
      small.addEventListener("change", changed);
      return () => small.removeEventListener("change", changed);
    },
    () => small.matches,
  );
}

type Props = {
  chat: Chat;
  phone: boolean;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  hood: boolean;
  onHood: (on: boolean) => void;
  /** Hide the round button where it would cover something. A new reply still shows it. */
  hideButton: boolean;
};

/** The round agent button and the chat window it opens. The window stays mounted while closed,
 *  so the draft and the conversation are still there when it opens again. */
export default function ChatPopup(props: Props) {
  const { chat, phone, open, onOpen, onClose, inputRef, hood, onHood, hideButton } = props;
  const { messages } = chat;
  const box = useRef<HTMLDivElement>(null);
  const [readUpTo, setReadUpTo] = useState(0); // id of the last message seen before closing

  useEffect(() => {
    if (open) setReadUpTo(messages.at(-1)?.id ?? 0);
  }, [open, messages]);
  const unread = open ? 0 : messages.filter((m) => m.from !== "customer" && m.id > readUpTo).length;

  // Phones only: stop the page behind from scrolling, and stay above the on-screen keyboard.
  useEffect(() => {
    const view = window.visualViewport;
    const el = box.current;
    if (!phone || !open || !el) return;
    const fit = () => {
      if (!view || view.scale !== 1) return; // zoomed in by the visitor, not the keyboard
      el.style.top = `${view.offsetTop}px`;
      el.style.height = `${view.height}px`;
    };
    fit();
    document.body.style.overflow = "hidden";
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    return () => {
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", fit);
      document.body.style.overflow = "";
      el.style.top = el.style.height = "";
    };
  }, [phone, open]);

  return (
    <>
      <div
        ref={box}
        id="chat"
        role="dialog"
        aria-label="Chat with Southlane Support"
        aria-modal={phone}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        className={`chat-pop fixed inset-x-0 top-0 z-30 h-dvh flex-col bg-white md:inset-x-auto md:top-auto md:right-6 md:bottom-26 md:h-[min(680px,100dvh-128px)] md:w-100 md:rounded-3xl md:shadow-[0_24px_70px_-16px_rgba(22,24,29,0.45),0_0_0_1px_rgba(22,24,29,0.06)] ${open ? "flex" : "hidden"}`}
      >
        <ChatWindow
          chat={chat}
          inputRef={inputRef}
          phone={phone}
          onClose={onClose}
          hood={hood}
          onHood={onHood}
        >
          {hood && <UnderTheHood messages={messages} />}
        </ChatWindow>
      </div>

      {(open ? !phone : !hideButton || unread > 0) && (
        <button
          type="button"
          onClick={open ? onClose : onOpen}
          aria-expanded={open}
          aria-controls="chat"
          aria-label={
            open ? "Close the chat" : unread ? `Open the chat, ${unread} new` : "Open the chat"
          }
          className="fixed right-5 bottom-5 z-20 rounded-full shadow-[0_10px_30px_-8px_rgba(194,80,10,0.7)] transition hover:brightness-110 md:right-6"
        >
          {open ? (
            <span className="grid size-16 place-items-center rounded-full bg-brand text-white">
              <ChevronDown className="size-8" />
            </span>
          ) : (
            <img src={agent} alt="" className="size-16" />
          )}
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full border-2 border-white bg-[#c93030] text-xs font-bold text-white">
              {unread}
            </span>
          )}
        </button>
      )}
    </>
  );
}
