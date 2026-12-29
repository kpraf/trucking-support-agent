import { useCallback, useEffect, useRef, useState } from "react";

import agent from "./assets/agent.svg";
import ChatWindow from "./ChatWindow.tsx";
import { DEMO, REPO, STATS, TRY_IT } from "./content.ts";
import { Coverage, Faq, Footer, Services } from "./Sections.tsx";
import Hero from "./Hero.tsx";
import UnderTheHood from "./UnderTheHood.tsx";
import { useChat } from "./useChat.ts";

export default function App() {
  const chat = useChat();
  const demo = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const hero = useRef<HTMLElement>(null);
  const footer = useRef<HTMLElement>(null);
  const [hideChatButton, setHideChatButton] = useState(true);

  const openChat = useCallback(() => {
    demo.current?.scrollIntoView();
    input.current?.focus({ preventScroll: true });
  }, []);

  function track(waybill: string) {
    openChat();
    chat.send(`nasan na po yung delivery ko? ${waybill}`);
  }

  // The round chat button hides where it would repeat a chat button or cover the footer links.
  useEffect(() => {
    const inView = new Set<Element>();
    const watcher = new IntersectionObserver((entries) => {
      for (const e of entries) e.isIntersecting ? inView.add(e.target) : inView.delete(e.target);
      setHideChatButton(inView.size > 0);
    });
    for (const ref of [hero, demo, footer]) if (ref.current) watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, []);

  return (
    <>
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

      <Hero ref={hero} onChat={openChat} onTrack={track} />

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

        <section id="demo" ref={demo} className="gutter section-top section-bottom bg-[#dde5ef]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-muted">/ Try our AI support</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-[36px] sm:leading-[1.08]">
                Chat in the language you actually use.
              </h2>
            </div>
            <span className="rounded-full bg-brand/15 px-3.5 py-1.5 text-sm font-semibold text-[#8f3a05]">
              Demo: fake data
            </span>
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-[3fr_2fr]">
            <ChatWindow chat={chat} inputRef={input} />
            <UnderTheHood messages={chat.messages} />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <span className="mr-1 text-sm text-muted">
              Try it with waybill {DEMO.waybill} and digits {DEMO.last4}:
            </span>
            {TRY_IT.map((t) => (
              <button
                key={t.label}
                type="button"
                disabled={chat.busy}
                onClick={() => chat.send(t.text)}
                className="rounded-full bg-white px-4 py-2 text-sm font-semibold transition hover:bg-charcoal hover:text-white disabled:opacity-50"
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <Coverage onChat={openChat} />
        <Faq />
      </main>
      <Footer ref={footer} />

      {!hideChatButton && (
        <button
          type="button"
          onClick={openChat}
          aria-label="Open the chat"
          className="fixed right-5 bottom-5 z-10 rounded-full shadow-[0_10px_30px_-8px_rgba(194,80,10,0.7)] transition hover:brightness-110"
        >
          <img src={agent} alt="" className="size-16" />
        </button>
      )}
    </>
  );
}
