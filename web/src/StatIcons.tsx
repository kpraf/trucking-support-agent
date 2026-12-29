import type { ReactNode } from "react";

/** The four icons under the hero: charcoal outlines with one orange part each. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 56 56"
      aria-hidden="true"
      fill="none"
      stroke="#2b2d31"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-12 shrink-0 sm:size-14"
    >
      {children}
    </svg>
  );
}

/** A folded map with a pin on it. */
export function TownsIcon() {
  return (
    <Icon>
      <path d="M17 21 6 25v25l14-5 16 5 14-5V20l-7 2.5" />
      <path d="M20 33v12M36 41v9" />
      <path
        fill="#f97807"
        stroke="#f97807"
        d="M30 5a11.5 11.5 0 0 0-11.5 11.5C18.5 25 30 35.5 30 35.5S41.5 25 41.5 16.5A11.5 11.5 0 0 0 30 5Z"
      />
      <circle cx="30" cy="16.5" r="4.2" fill="#fff" stroke="none" />
    </Icon>
  );
}

/** A hub with its roller door open and a parcel inside. */
export function HubsIcon() {
  return (
    <Icon>
      <path d="M5 50V21L28 7l23 14v29" />
      <path d="M2.5 50h51M14 50V28h28v22M14 34.5h28" />
      <path fill="#f97807" stroke="#f97807" d="M21.5 41h13v8.5h-13z" />
      <path stroke="#fff" strokeWidth="2.4" d="M28 41v3.2" />
    </Icon>
  );
}

/** A calendar with the day ticked off. */
export function DaysIcon() {
  return (
    <Icon>
      <path d="M26 49H12a6 6 0 0 1-6-6V16a6 6 0 0 1 6-6h30a6 6 0 0 1 6 6v10" />
      <path d="M6 21.5h42M17 5v9M37 5v9" />
      <path d="M15.5 30.5h.1M25 30.5h.1M15.5 39.5h.1" strokeWidth="4.5" />
      <circle cx="40" cy="40" r="11.5" fill="#f97807" stroke="#f97807" />
      <path stroke="#fff" d="m34.8 40.3 3.7 3.7 6.8-7.2" />
    </Icon>
  );
}

/** A chat bubble with a clock on it. */
export function SupportIcon() {
  return (
    <Icon>
      <path d="M50 24v-6a8 8 0 0 0-8-8H14a8 8 0 0 0-8 8v16a8 8 0 0 0 8 8v8.5L23.5 42" />
      <path d="M16 21.5h18M16 30.5h8" />
      <circle cx="40" cy="38" r="12.5" fill="#f97807" stroke="#f97807" />
      <path stroke="#fff" d="M40 31v7.5l5 3" />
    </Icon>
  );
}
