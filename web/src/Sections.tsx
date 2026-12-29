import {
  CalendarDays,
  ChevronDown,
  MapPin,
  Package,
  SendHorizontal,
  ShieldCheck,
  Sofa,
  TriangleAlert,
} from "lucide-react";
import type { ReactNode, Ref } from "react";

import agent from "./assets/agent.svg";
import sofa from "./assets/sofa.webp";
import warehouse from "./assets/warehouse.webp";
import { DEMO, FAQ, REPO, TRY_IT } from "./content.ts";
import { Logo } from "./Hero.tsx";

const heading = "text-3xl font-bold tracking-tight sm:text-[36px] sm:leading-[1.08]";
const chatButton =
  "rounded-full bg-brand px-6 py-3 font-semibold text-white transition hover:brightness-110";

function Icon({ children }: { children: ReactNode }) {
  return (
    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand text-white [&>svg]:size-5.5">
      {children}
    </span>
  );
}

function Card(props: {
  icon: ReactNode;
  title: string;
  text: string;
  dark?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <article
      className={`flex min-h-56 flex-col justify-between gap-8 rounded-[20px] p-6 ${props.dark ? "bg-charcoal text-white" : "bg-white"} ${props.className ?? ""}`}
    >
      <Icon>{props.icon}</Icon>
      {props.children}
      <div>
        <h3 className="text-xl font-bold tracking-tight">{props.title}</h3>
        <p className={`mt-2 leading-relaxed ${props.dark ? "text-white/75" : "text-muted"}`}>
          {props.text}
        </p>
      </div>
    </article>
  );
}

function PhotoCard(props: {
  icon: ReactNode;
  title: string;
  text: string;
  photo: string;
  alt: string;
  className?: string;
}) {
  return (
    <article
      className={`relative flex flex-col overflow-hidden rounded-[20px] bg-white ${props.className ?? ""}`}
    >
      <div className="relative min-h-52 flex-1">
        <img
          src={props.photo}
          alt={props.alt}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
      <span className="absolute top-6 left-6">
        <Icon>{props.icon}</Icon>
      </span>
      <div className="mt-auto p-6">
        <h3 className="text-xl font-bold tracking-tight">{props.title}</h3>
        <p className="mt-2 leading-relaxed text-muted">{props.text}</p>
      </div>
    </article>
  );
}

export function Services({ onChat }: { onChat: () => void }) {
  return (
    <section id="services" className="gutter section-top section-bottom">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-sm font-medium text-muted">/ Why receivers trust us</p>
          <h2 className={`mt-2 ${heading}`}>Your delivery, handled with care.</h2>
        </div>
        <button type="button" onClick={onChat} className={chatButton}>
          Chat with us
        </button>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card
          dark
          className="lg:row-span-2"
          icon={<ShieldCheck />}
          title="Your address stays private"
          text="We only share delivery details after you verify with your waybill and the last 4 digits of your mobile."
        >
          <dl className="space-y-4 rounded-2xl bg-white/8 p-5 text-sm">
            <div>
              <dt className="text-white/60">What the chat shows</dt>
              <dd className="mt-1 font-semibold">Brgy. Santa Monica, San Pablo, Laguna</dd>
            </div>
            <div>
              <dt className="text-white/60">What it never shows</dt>
              <dd className="mt-1 font-semibold">House number, street, full mobile number</dd>
            </div>
          </dl>
        </Card>
        <PhotoCard
          className="lg:row-span-2"
          photo={warehouse}
          alt="Cardboard boxes stacked on warehouse shelves"
          icon={<Package />}
          title="From shipper to your door"
          text="Pickup, hub sorting and delivery, tracked at every step."
        />
        <Card
          icon={<CalendarDays />}
          title="Reschedule in the chat"
          text="Not home? Move your delivery to another day within the week, Monday to Saturday."
        />
        <Card
          dark
          icon={<TriangleAlert />}
          title="Damaged item? Report it in the chat"
          text="Within 7 days of delivery. We open a claim and a teammate follows up."
        />
        <PhotoCard
          className="min-h-[420px] md:col-span-2 lg:col-span-3 lg:min-h-[clamp(400px,28vw,540px)] lg:flex-row-reverse"
          photo={sofa}
          alt="Living room with a sofa, dining set and refrigerator"
          icon={<Sofa />}
          title="Big and bulky items"
          text="Refs, sofas, dining sets, cement, steel bars."
        />
      </div>
    </section>
  );
}

/** Sample messages. Each one opens the chat and sends itself. */
export function TryIt(props: {
  busy: boolean;
  onChat: () => void;
  onSay: (text: string) => void;
  onHood: () => void;
}) {
  return (
    <section id="demo" className="gutter section-top section-bottom bg-[#dde5ef]">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-sm font-medium text-muted">/ Try our AI support</p>
          <h2 className={`mt-2 ${heading}`}>Chat in the language you actually use.</h2>
        </div>
        <button type="button" onClick={props.onChat} className={chatButton}>
          Chat with us
        </button>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="rounded-[20px] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xl font-bold tracking-tight">Pick a message to send</h3>
            <span className="rounded-full bg-brand/15 px-3.5 py-1.5 text-sm font-semibold text-[#8f3a05]">
              Demo: fake data
            </span>
          </div>
          <p className="mt-2 text-muted">
            These use waybill {DEMO.waybill} and last 4 digits {DEMO.last4}.
          </p>
          <ul className="mt-6 space-y-5">
            {TRY_IT.map((t) => (
              <li key={t.label}>
                <button
                  type="button"
                  disabled={props.busy}
                  onClick={() => props.onSay(t.text)}
                  className="group block w-full text-left disabled:opacity-50"
                >
                  <span className="text-sm font-semibold text-muted">{t.label}</span>
                  <span className="mt-1.5 flex items-center gap-3">
                    <span className="rounded-[20px] rounded-br-md bg-brand-deep px-4 py-2.5 text-white transition group-hover:brightness-110">
                      {t.text}
                    </span>
                    <SendHorizontal
                      className="size-5 shrink-0 text-brand-deep transition group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col items-start justify-between gap-8 rounded-[20px] bg-charcoal p-6 text-white">
          <img src={agent} alt="" className="size-16" />
          <div>
            <h3 className="text-xl font-bold tracking-tight">See what it does behind the chat</h3>
            <p className="mt-2 leading-relaxed text-white/75">
              The chat has an &quot;Under the hood&quot; switch. Turn it on to see every tool call
              the AI makes, and what the rule checks allowed or blocked.
            </p>
            <button
              type="button"
              onClick={props.onHood}
              className="mt-5 rounded-full border-[1.5px] border-white/40 px-6 py-3 font-semibold transition hover:bg-white hover:text-ink"
            >
              Open the chat with it on
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

// Rough positions, only to show where the hubs are relative to each other.
const HUBS = [
  { name: "Imus", province: "Cavite", x: 92, y: 74, left: true },
  { name: "Dasmariñas", province: "Cavite", x: 108, y: 128, left: true },
  { name: "Santa Rosa", province: "Laguna", x: 206, y: 134, left: false },
  { name: "Calamba", province: "Laguna", x: 236, y: 196, left: false },
];

function HubMap() {
  return (
    <svg
      viewBox="0 0 420 300"
      role="img"
      aria-label="Map sketch of hubs in Imus, Dasmariñas, Santa Rosa and Calamba"
      className="h-auto w-full"
    >
      <path
        fill="#e4eaf2"
        d="M22 92 60 66l34-26 40 4 26 22 14 34-4 42 14 38-22 40-46 12-50-22-34-44-14-40Z"
      />
      <path
        fill="#d5deea"
        d="m160 66 32 2 26 30 26 34 40 10 58-4 44 34-8 56-50 36-64-8-46-28-34-6-12-22-14-38 4-42Z"
      />
      <path fill="#b9d3ea" d="m218 40 74-14 66 24 12 52-28 32-58 4-40-10-26-34-14-28Z" />
      <text x="306" y="86" textAnchor="middle" className="fill-[#4c708f] text-[12px]">
        Laguna de Bay
      </text>
      <text x="66" y="196" className="fill-muted text-[13px] font-semibold">
        CAVITE
      </text>
      <text x="300" y="222" className="fill-muted text-[13px] font-semibold">
        LAGUNA
      </text>
      <path
        d="M92 74 108 128 206 134 236 196"
        fill="none"
        stroke="#f97807"
        strokeWidth="2.5"
        strokeDasharray="2 7"
        strokeLinecap="round"
      />
      {HUBS.map((h) => (
        <g key={h.name}>
          <path
            transform={`translate(${h.x - 10} ${h.y - 26})`}
            fill="#f97807"
            fillRule="evenodd"
            d="M10 0a10 10 0 0 0-10 10c0 7 10 17 10 17s10-10 10-17A10 10 0 0 0 10 0Zm0 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"
          />
          <text
            x={h.left ? h.x - 15 : h.x + 15}
            y={h.y - 10}
            textAnchor={h.left ? "end" : "start"}
            className="fill-ink text-[13px] font-bold"
          >
            {h.name}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function Coverage({ onChat }: { onChat: () => void }) {
  return (
    <section id="coverage" className="gutter section-top grid gap-4 lg:grid-cols-2">
      <div className="rounded-[20px] bg-white p-6">
        <h2 className="text-2xl font-bold tracking-tight">4 hubs across Laguna and Cavite</h2>
        <p className="mt-2 text-muted">Calamba, Santa Rosa, Dasmariñas and Imus.</p>
        <div className="mt-4">
          <HubMap />
        </div>
      </div>
      <div className="flex flex-col justify-between gap-10 rounded-[20px] bg-white p-6">
        <div className="flex flex-1 flex-col">
          <h2 className="text-2xl font-bold tracking-tight">Hub to your barangay</h2>
          <ol className="mt-8 flex flex-1 flex-col">
            {["Shipper", "Calamba Hub", "Brgy. Santa Monica, San Pablo"].map((stop, i, all) => {
              const last = i === all.length - 1;
              return (
                <li
                  key={stop}
                  className={`relative flex items-start gap-4 ${last ? "" : "min-h-20 flex-1"}`}
                >
                  {!last && <span className="absolute top-5 bottom-0 left-[13px] w-1 bg-brand" />}
                  <span className="relative grid size-[30px] shrink-0 place-items-center rounded-full bg-brand text-white">
                    {last ? (
                      <MapPin className="size-4" />
                    ) : (
                      <span className="size-2.5 rounded-full bg-white" />
                    )}
                  </span>
                  <span className="text-lg leading-[30px] font-semibold">{stop}</span>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-black/8 pt-6">
          <div>
            <p className="font-semibold">Need to change your delivery day?</p>
            <p className="text-sm text-muted">Scheduled delivery, Mon to Sat</p>
          </div>
          <button type="button" onClick={onChat} className={chatButton}>
            Chat with us
          </button>
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section
      id="faq"
      className="gutter section-top section-bottom grid gap-8 lg:grid-cols-[2fr_3fr]"
    >
      <h2 className={heading}>Mga madalas itanong</h2>
      <div className="space-y-3">
        {FAQ.map((f) => (
          <details key={f.q} className="group rounded-[20px] bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-[20px] p-6 text-lg font-semibold [&::-webkit-details-marker]:hidden">
              {f.q}
              <ChevronDown
                className="size-5 shrink-0 text-brand transition group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="max-w-[65ch] px-6 pb-6 leading-relaxed text-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Footer({ ref }: { ref: Ref<HTMLElement> }) {
  return (
    <footer ref={ref} className="bg-charcoal text-white">
      <div className="gutter flex flex-wrap items-center justify-between gap-x-10 gap-y-6 py-12">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="text-lg leading-[1.05] font-bold">
            Southlane
            <br />
            Trucking
          </span>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-white/70">
          Southlane Trucking is a fictional company for a portfolio demo. All data is fake. Card
          photos by CHUTTERSNAP and Francesca Tosolini on Unsplash.
        </p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium">
          <a href="https://kpraferosa.dev" className="hover:underline">
            kpraferosa.dev
          </a>
          <a href={REPO} className="hover:underline">
            GitHub
          </a>
          <a href={`${REPO}/blob/master/evals/README.md`} className="hover:underline">
            How the evals work
          </a>
        </nav>
      </div>
    </footer>
  );
}
