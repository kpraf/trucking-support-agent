import { useCallback, useEffect, useRef, useState } from "react";

import ChatPopup, { usePhone } from "./ChatPopup.tsx";
import { REPO, STATS } from "./content.ts";
import { Coverage, Faq, Footer, Services, TryIt } from "./Sections.tsx";
import Hero from "./Hero.tsx";
import { DaysIcon, HubsIcon, SupportIcon, TownsIcon } from "./StatIcons.tsx";
import { useChat } from "./useChat.ts";

/** Same order as STATS. */
const STAT_ICONS = [TownsIcon, HubsIcon, DaysIcon, SupportIcon];

export default function App() {
  const chat = useChat();
  const phone = usePhone();
  const [open, setOpen] = useState(false);
  const [hood, setHood] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const opener = useRef<HTMLElement | null>(null);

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

  return (
    <>
      <div inert={phone && open}>
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gutter text-xs text-muted sm:text-[13px]">
          <p>AI support agent, a portfolio project by Kester Praferosa</p>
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
          onChat={openChat}
          onTrack={(waybill) => say(`nasan na po yung delivery ko? ${waybill}`)}
        />

        <main>
          {/* Half over the hero, half over the page, so the two sections join up. */}
          <div className="gutter relative z-10 -mt-12 lg:-mt-16">
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 rounded-[28px] bg-white px-5 py-7 shadow-[0_24px_60px_-24px_rgba(22,24,29,0.35)] sm:px-8 lg:grid-cols-4 lg:gap-x-0 lg:divide-x lg:divide-black/10 lg:px-0 lg:py-9">
              {STATS.map((s, i) => {
                const StatIcon = STAT_ICONS[i];
                return (
                  <li
                    key={s.big}
                    className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4 lg:flex-col lg:items-start xl:flex-row xl:items-center lg:px-[clamp(16px,2vw,36px)]"
                  >
                    <StatIcon />
                    <span>
                      <span className="block text-2xl leading-none font-bold tracking-tight xl:text-[30px]">
                        {s.big}
                      </span>
                      <span className="mt-1.5 block leading-snug text-muted">{s.small}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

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
          <Faq onChat={openChat} />
        </main>
        <Footer />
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
      />
    </>
  );
}
