import {
  CalendarDays,
  MapPin,
  Package,
  Plus,
  SendHorizontal,
  ShieldCheck,
  Sofa,
  TriangleAlert,
} from "lucide-react";
import type { ReactNode } from "react";

import agent from "./assets/agent.svg";
import door from "./assets/door.webp";
import hubMap from "./assets/hub-map.svg";
import sofa from "./assets/sofa.webp";
import tornBox from "./assets/torn-box.webp";
import warehouse from "./assets/warehouse.webp";
import { DEMO, FAQ, REPO, TRY_IT } from "./content.ts";
import { Logo } from "./Hero.tsx";

const heading = "text-3xl font-bold tracking-tight sm:text-[36px] sm:leading-[1.08]";
const chatButton =
  "rounded-full bg-brand px-6 py-3 font-semibold text-white transition hover:brightness-110";

function Icon({ children }: { children: ReactNode }) {
  return (
    <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand text-white [&>svg]:size-7">
      {children}
    </span>
  );
}

function Card(props: {
  icon: ReactNode;
  title: string;
  text: string;
  dark?: boolean;
  /** Dark photo behind the whole card, for dark cards only. */
  backdrop?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <article
      className={`relative isolate flex min-h-56 flex-col justify-between gap-8 overflow-hidden rounded-[20px] p-6 sm:p-7 ${props.dark ? "bg-charcoal text-white" : "bg-white"} ${props.className ?? ""}`}
    >
      {props.backdrop && (
        <>
          <img
            src={props.backdrop}
            alt=""
            loading="lazy"
            className="absolute inset-0 -z-20 h-full w-full object-cover"
          />
          <span className="absolute inset-0 -z-10 bg-linear-to-t from-charcoal from-30% via-charcoal/70 via-60% to-transparent" />
        </>
      )}
      <Icon>{props.icon}</Icon>
      {props.children}
      <div>
        <h3 className="text-2xl leading-tight font-bold tracking-tight">{props.title}</h3>
        <p className={`mt-2.5 text-lg leading-snug ${props.dark ? "text-white/80" : "text-muted"}`}>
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
  textClass?: string;
}) {
  return (
    <article
      className={`relative flex flex-col overflow-hidden rounded-[20px] bg-white ${props.className ?? ""}`}
    >
      <div className="relative min-h-48 flex-1">
        <img
          src={props.photo}
          alt={props.alt}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
      <span className="absolute top-6 left-6 sm:top-7 sm:left-7">
        <Icon>{props.icon}</Icon>
      </span>
      <div className={`mt-auto p-6 sm:p-7 ${props.textClass ?? ""}`}>
        <h3 className="text-2xl leading-tight font-bold tracking-tight">{props.title}</h3>
        <p className="mt-2.5 text-lg leading-snug text-muted">{props.text}</p>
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
          backdrop={door}
          className="min-h-[600px] lg:row-span-2"
          icon={<ShieldCheck />}
          title="Your address stays private"
          text="We only share delivery details after you verify with your waybill and the last 4 digits of your mobile."
        >
          <dl className="mt-auto space-y-4 rounded-2xl bg-charcoal/75 p-5 backdrop-blur-sm">
            <div>
              <dt className="text-white/70">What the chat shows</dt>
              <dd className="mt-1 text-lg leading-snug font-semibold">
                Brgy. Santa Monica, San Pablo, Laguna
              </dd>
            </div>
            <div>
              <dt className="text-white/70">What it never shows</dt>
              <dd className="mt-1 text-lg leading-snug font-semibold">
                House number, street, full mobile number
              </dd>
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
          dark
          icon={<CalendarDays />}
          title="Reschedule in the chat"
          text="Not home? Move your delivery to another day within the week, Monday to Saturday."
        >
          <div className="space-y-2 leading-snug">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand-deep px-4 py-2.5">
              Pwede po bang Saturday na lang?
            </p>
            <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-ink">
              Sige po. Ililipat ko sa Saturday, tama ba?
            </p>
          </div>
        </Card>
        <PhotoCard
          photo={tornBox}
          alt="Torn cardboard box"
          icon={<TriangleAlert />}
          title="Damaged item? Report it in the chat"
          text="Within 7 days of delivery. We open a claim and a teammate follows up."
        />
        <PhotoCard
          className="min-h-[420px] md:col-span-2 lg:col-span-3 lg:min-h-[clamp(400px,28vw,540px)] lg:flex-row-reverse"
          textClass="lg:w-[26%] lg:[&>h3]:text-3xl"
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
              Demo: sample data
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

// Each pin is the middle of that city on hub-map.svg. The hubs have no street address.
const HUBS = [
  { name: "Imus", x: 156, y: 105, left: true },
  { name: "Dasmariñas", x: 169, y: 143, left: true },
  { name: "Santa Rosa", x: 225, y: 162, left: false },
  { name: "Calamba", x: 238, y: 201, left: false },
];

function HubMap() {
  // Drawn 480 wide and shrunk on phones, so phones get bigger letters.
  const water = "fill-[#40668a] text-[17px] sm:text-[12px]";
  const province = "fill-muted text-[17px] font-semibold tracking-wider sm:text-[12px]";
  return (
    <svg
      viewBox="0 0 480 321"
      role="img"
      aria-label="Map of Cavite and Laguna with the covered cities and towns shaded, and hubs in Imus, Dasmariñas, Santa Rosa and Calamba"
      className="h-auto w-full rounded-2xl"
    >
      <image href={hubMap} width="480" height="321" />
      <text x="70" y="52" textAnchor="middle" className={water}>
        Manila Bay
      </text>
      <text x="246" y="72" textAnchor="middle" className={water}>
        <tspan x="246">Laguna</tspan>
        <tspan x="246" dy="1.15em">
          de Bay
        </tspan>
      </text>
      <text x="92" y="212" textAnchor="middle" className={province}>
        CAVITE
      </text>
      <text x="414" y="212" textAnchor="middle" className={province}>
        LAGUNA
      </text>
      {HUBS.map((h) => (
        <g key={h.name}>
          <path
            transform={`translate(${h.x - 10} ${h.y - 26})`}
            fill="#f97807"
            stroke="#fff"
            strokeWidth="1.2"
            fillRule="evenodd"
            d="M10 0a10 10 0 0 0-10 10c0 7 10 17 10 17s10-10 10-17A10 10 0 0 0 10 0Zm0 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"
          />
          <text
            x={h.left ? h.x - 14 : h.x + 14}
            y={h.y - 10}
            textAnchor={h.left ? "end" : "start"}
            stroke="#fff"
            strokeWidth="3.5"
            strokeLinejoin="round"
            paintOrder="stroke"
            className="fill-ink text-[19px] font-bold sm:text-[13px]"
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
        <p className="mt-3 flex items-center gap-2 text-sm text-muted">
          <span className="size-3.5 shrink-0 rounded bg-[#fbc48d]" />
          The 17 cities and towns we deliver to
        </p>
      </div>
      <div className="flex flex-col gap-4">
        <div className="rounded-[20px] bg-white p-6">
          <h2 className="text-2xl font-bold tracking-tight">Hub to your barangay</h2>
          <ol className="mt-5">
            {["Shipper", "Calamba Hub", "Brgy. Santa Monica, San Pablo"].map((stop, i, all) => {
              const last = i === all.length - 1;
              return (
                <li key={stop} className={`relative flex items-start gap-4 ${last ? "" : "pb-5"}`}>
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
        <div className="flex flex-1 flex-col justify-between gap-6 rounded-[20px] bg-white p-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Need to change your delivery day?</h2>
            <p className="mt-2 text-muted">Pick any day in the next 7 days, Monday to Saturday.</p>
          </div>
          <ul
            aria-hidden="true"
            className="grid max-h-40 min-h-14 flex-1 grid-cols-7 gap-1.5 text-xs font-semibold sm:gap-2 sm:text-sm"
          >
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <li
                key={day}
                className={`grid place-items-center rounded-xl ${day === "Sun" ? "bg-page text-muted line-through" : "bg-[#fbc48d]/45"}`}
              >
                {day}
              </li>
            ))}
          </ul>
          <button type="button" onClick={onChat} className={`self-start ${chatButton}`}>
            Chat with us
          </button>
        </div>
      </div>
    </section>
  );
}

export function Faq({ onChat }: { onChat: () => void }) {
  return (
    <section id="faq" className="gutter section-top section-bottom">
      <p className="text-sm font-medium text-muted">/ FAQ</p>
      <h2 className={`mt-2 ${heading}`}>Mga madalas itanong</h2>
      <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_2fr]">
        <aside className="flex flex-col justify-between gap-10 rounded-[20px] bg-charcoal p-6 text-white max-lg:order-last">
          <img src={agent} alt="" className="size-16" />
          <div>
            <h3 className="text-2xl font-bold tracking-tight">May iba pang tanong?</h3>
            <p className="mt-2 leading-relaxed text-white/75">
              Itanong sa AI support namin, kahit anong oras. Pwede sa English, Taglish o Tagalog.
            </p>
            <button type="button" onClick={onChat} className={`mt-6 ${chatButton}`}>
              Chat with us
            </button>
          </div>
        </aside>
        <div className="divide-y divide-black/10 rounded-[20px] bg-white px-6">
          {FAQ.map((f, i) => (
            <details key={f.q} name="faq" open={i === 0} className="faq group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-lg font-semibold tracking-tight transition-colors hover:text-brand-deep sm:text-xl [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-page text-ink transition group-open:rotate-45 group-open:bg-brand group-open:text-white">
                  <Plus className="size-5" aria-hidden="true" />
                </span>
              </summary>
              <p className="max-w-[62ch] pr-6 pb-7 leading-relaxed text-muted sm:pr-16">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Tall enough that the round chat button stays under the links. */
export function Footer() {
  return (
    <footer className="bg-charcoal text-white">
      <div className="gutter flex flex-wrap items-center justify-between gap-x-10 gap-y-6 py-24">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="text-lg leading-[1.05] font-bold">
            Southlane
            <br />
            Trucking
          </span>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-white/70">
          Southlane Trucking is a portfolio project by Kester Praferosa. All deliveries are sample
          data. Card photos by CHUTTERSNAP, Francesca Tosolini, Paul Lichtblau and Paper Textures,
          hero photo by Mason Gemelke (edited), all on Unsplash. Map simplified from NAMRIA and PSA
          boundaries via OCHA,{" "}
          <a
            href="https://creativecommons.org/licenses/by/3.0/igo/"
            className="underline underline-offset-2"
          >
            CC BY 3.0 IGO
          </a>
          .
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
