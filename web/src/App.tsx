import { useCallback, useEffect, useRef, useState } from "react";

import ChatPopup, { usePhone } from "./ChatPopup.tsx";
import { REPO, STATS } from "./content.ts";
import { Coverage, Faq, Footer, Services, TryIt } from "./Sections.tsx";
import Hero from "./Hero.tsx";
import { useChat } from "./useChat.ts";

export default function App() {
  const chat = useChat();
  const phone = usePhone();
  const [open, setOpen] = useState(false);
  const [hood, setHood] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const hero = useRef<HTMLElement>(null);
  const footer = useRef<HTMLElement>(null);
  const [hideChatButton, setHideChatButton] = useState(true);

  const openChat = useCallback(() => {
    opener.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  }, []);
  const closeChat = useCallback(() => setOpen(false), []);

  // Focus follows the chat: into it when it opens, back to the button that opened it after.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    const chatBox = document.getElementById("chat");
    if (!open) {
      const button = opener.current?.isConnected
        ? opener.current
        : document.querySelector<HTMLElement>("[aria-controls=chat]");
      button?.focus({ preventScroll: true });
    }
    // On phones focusing the text box would throw the keyboard over the conversation.
    else if (phone) chatBox?.querySelector<HTMLElement>("[tabindex]")?.focus();
    else input.current?.focus({ preventScroll: true });
  }, [open, phone]);

  function say(text: string) {
    openChat();
    chat.send(text);
  }

  // The round chat button would cover the Track box on phones, and the footer links.
  useEffect(() => {
    const inView = new Set<Element>();
    const watcher = new IntersectionObserver((entries) => {
      for (const e of entries) e.isIntersecting ? inView.add(e.target) : inView.delete(e.target);
      setHideChatButton(inView.size > 0);
    });
    for (const ref of [hero, footer]) if (ref.current) watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, []);

  return (
    <>
      <div inert={phone && open}>
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gutter text-xs text-muted sm:text-[13px]">
          <p>Fictional company. AI support agent demo by Kester Praferosa</p>
          <nav aria-label="About this demo" className="hidden gap-5 font-medium sm:flex">
            <a href="#demo" className="hover:text-ink">
              How it works
            </a>
            <a href={REPO} className="hover:text-ink">
              GitHub
            </a>
          </nav>
        </div>

        <Hero
          ref={hero}
          onChat={openChat}
          onTrack={(waybill) => say(`nasan na po yung delivery ko? ${waybill}`)}
        />

        <main>
          <ul className="gutter grid grid-cols-2 gap-4 pt-8 lg:grid-cols-4">
            {STATS.map((s) => (
              <li
                key={s.big}
                className="flex flex-col justify-center gap-x-4 rounded-[28px] bg-white px-6 py-4 sm:flex-row sm:items-center sm:justify-start sm:rounded-full"
              >
                <span className="shrink-0 text-2xl font-bold tracking-tight">{s.big}</span>
                <span className="text-sm leading-snug text-muted">{s.small}</span>
              </li>
            ))}
          </ul>

          <Services onChat={openChat} />
          <TryIt
            busy={chat.busy}
            onChat={openChat}
            onSay={say}
            onHood={() => {
              setHood(true);
              openChat();
            }}
          />
          <Coverage onChat={openChat} />
          <Faq />
        </main>
        <Footer ref={footer} />
      </div>

      <ChatPopup
        chat={chat}
        phone={phone}
        open={open}
        onOpen={openChat}
        onClose={closeChat}
        inputRef={input}
        hood={hood}
        onHood={setHood}
        hideButton={hideChatButton}
      />
    </>
  );
}
