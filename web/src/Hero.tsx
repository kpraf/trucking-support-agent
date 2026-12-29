import { ArrowRight, MessageCircleMore, Package } from "lucide-react";
import { type FormEvent, useState } from "react";

import photo from "./assets/hero.webp";

export function Logo({ ring = "#ffffff" }: { ring?: string }) {
  return (
    <svg viewBox="0 0 92 84" aria-hidden="true" className="h-10 w-11 shrink-0">
      <path
        fill={ring}
        fillRule="evenodd"
        d="M41 45C16 50-1 61 0 71c2 10 24 13 49 8s42-17 41-27c-2-9-24-12-49-7Zm2 7c17-4 32-3 33 3s-11 12-28 16-33 3-34-2 12-13 29-17Z"
      />
      <path
        fill="#f97807"
        fillRule="evenodd"
        d="M53 0a24 24 0 0 0-24 24c0 17 24 41 24 41s24-24 24-41A24 24 0 0 0 53 0Zm0 13a11 11 0 1 0 0 22 11 11 0 0 0 0-22Z"
      />
    </svg>
  );
}

const NAV = [
  ["Track", "#demo"],
  ["Services", "#services"],
  ["Coverage", "#coverage"],
  ["FAQ", "#faq"],
];

type Props = { onChat: () => void; onTrack: (waybill: string) => void };

export default function Hero({ onChat, onTrack }: Props) {
  const [waybill, setWaybill] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    if (waybill.trim()) onTrack(waybill.trim());
  }

  return (
    <header>
      <div className="hero-card relative isolate flex min-h-[calc(100svh-40px)] flex-col overflow-hidden gutter bg-[#1d3850] pt-5 pb-26 text-white lg:min-h-0 lg:p-0">
        <img
          src={photo}
          alt="White delivery truck on a lakeside highway with a mountain behind it"
          width={2200}
          height={1090}
          fetchPriority="high"
          className="absolute inset-0 -z-10 h-full w-full object-cover object-[70%_50%] lg:object-[35%_50%]"
        />
        {/* phones and tablets: darken the photo so the text over it stays readable */}
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-[#0f2436]/80 via-[#0f2436]/25 to-[#101418]/90 lg:hidden" />
        <div className="absolute inset-0 -z-10 hidden bg-linear-to-r from-[#0f1a24]/60 via-[#0f1a24]/35 via-30% to-transparent to-55% lg:block" />

        <div className="flex items-center justify-between lg:contents">
          <a
            href="#"
            className="hero-logo flex items-center gap-2"
            aria-label="Southlane Trucking, home"
          >
            <Logo />
            <span className="text-lg leading-[1.05] font-bold tracking-tight">
              Southlane
              <br />
              Trucking
            </span>
          </a>
          <nav aria-label="Main" className="hero-nav hidden font-medium lg:flex">
            {NAV.map(([label, href]) => (
              <a key={label} href={href} className="underline-offset-8 hover:underline">
                {label}
              </a>
            ))}
          </nav>
          <button
            type="button"
            onClick={onChat}
            className="hero-chat flex items-center justify-center gap-2 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold transition hover:brightness-110 lg:p-0"
          >
            <MessageCircleMore className="size-5" strokeWidth={2.2} />
            Chat with us
          </button>
        </div>

        <div className="hero-copy mt-auto pt-12 md:pt-40 lg:pt-0">
          <div className="hero-line h-1 w-16 bg-brand" />
          <h1 className="hero-title mt-4 text-[clamp(2rem,9vw,3.6rem)] leading-[1.03] font-bold tracking-[-0.014em]">
            Malalaking delivery
            <br />
            sa Laguna at Cavite,
            <br />
            <span className="text-brand">
              dumarating
              <br />
              sa tamang oras.
            </span>
          </h1>
          <p className="hero-sub mt-4 text-base leading-snug text-white/95 sm:text-lg">
            Track your delivery or chat with our AI support
            <br className="hidden sm:block" /> in English, Taglish or Tagalog. 24/7.
          </p>
        </div>

        <form
          onSubmit={submit}
          className="hero-track relative outline-offset-4 outline-brand has-[input:focus-visible]:outline-3 mt-5 flex h-15 rounded-full bg-white sm:max-w-xl lg:mt-0 lg:max-w-none"
        >
          <Package
            aria-hidden="true"
            strokeWidth={1.7}
            className="pointer-events-none absolute top-1/2 left-5 size-6 -translate-y-1/2 text-[#1a2440]"
          />
          <input
            value={waybill}
            onChange={(e) => setWaybill(e.target.value)}
            required
            maxLength={40}
            aria-label="Waybill number"
            placeholder="Waybill number (e.g. TRK-10006)"
            className="w-full min-w-0 rounded-l-full bg-transparent outline-none pr-3 pl-13 text-base text-ink placeholder:text-[13px] placeholder:text-[#667089] sm:placeholder:text-base lg:placeholder:text-[1em]"
          />
          <button
            type="submit"
            className="flex shrink-0 items-center justify-center gap-2 rounded-l-xl rounded-r-[30px] bg-brand px-5 text-lg font-bold transition hover:brightness-110 lg:p-0"
          >
            Track
            <ArrowRight className="hidden size-5 sm:block" />
          </button>
        </form>
      </div>
    </header>
  );
}
