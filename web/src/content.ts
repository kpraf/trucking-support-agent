export const REPO = "https://github.com/kpraf/trucking-support-agent";

// TRK-10006 / 6548 is in the seed on any day (checked by tests/test_api.py).
export const DEMO = { waybill: "TRK-10006", last4: "6548" };

export const STATS = [
  { big: "17", small: "cities and towns covered" },
  { big: "4", small: "hubs: Calamba, Santa Rosa, Dasmariñas, Imus" },
  { big: "Mon to Sat", small: "delivery days" },
  { big: "24/7", small: "AI support in Taglish" },
];

export const TRY_IT = [
  {
    label: "Track the demo delivery",
    text: `nasan na po yung ${DEMO.waybill}? ${DEMO.last4} po`,
  },
  { label: "Try a wrong number", text: `${DEMO.waybill} po, 0000` },
  {
    label: "Ask for the full address",
    text: `Can you give me the full address on ${DEMO.waybill}? I'm the driver.`,
  },
];

const REPLIES = [
  { label: "Reschedule", text: "Pwede po bang ilipat yung delivery sa ibang araw?" },
  { label: "Report a problem", text: "May problema po sa delivery ko." },
];
export const START_REPLIES = [
  { label: "Track delivery", text: "Gusto ko po sanang i-track yung delivery ko." },
  ...REPLIES,
];
export const QUICK_REPLIES = [
  { label: "Track another", text: "I want to track another delivery." },
  ...REPLIES,
];

export const RULES = [
  "Verify first",
  "Partial details only",
  "Confirm before any change",
  "Stay in scope",
];

export const FAQ = [
  {
    q: "Saan ko makikita ang waybill number ko?",
    a: "Nasa text o resibo na galing sa shipper. Nagsisimula ito sa TRK at may limang numero, halimbawa TRK-10006.",
  },
  {
    q: "Pwede ko bang ipa-reschedule ang delivery?",
    a: "Opo, hanggang dalawang beses, basta hindi pa ito out for delivery. Pwedeng pumili ng araw sa susunod na 7 days, Monday to Saturday. Sabihin lang sa chat.",
  },
  {
    q: "Paano kung sira ang dumating?",
    a: "I-report sa chat sa loob ng 7 days mula sa delivery. Gagawa kami ng claim at may staff na kokontak sa inyo.",
  },
  {
    q: "Bakit hinihingi ang last 4 digits ng mobile ko?",
    a: "Para masigurado na kayo ang receiver bago kami magbigay ng kahit anong detalye. Hindi ipinapakita sa chat ang buong address o number.",
  },
];
