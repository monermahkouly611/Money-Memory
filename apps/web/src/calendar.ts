/** The hero: the app's icon opened up into a month that ticks itself off. HTML and inline SVG, no script. */
import { html, raw, type Html } from "./html.js";
import { plain, t, type Lang, type TextKey } from "./i18n.js";
import { mark } from "./layout.js";
import { ltr } from "./parts.js";
import { formatIls } from "./pricing.js";

type State = "done" | "due" | "open";
interface Entry {
  name: TextKey;
  agorot: number;
  plus?: boolean;
  state: State;
}

/** An example month with made-up amounts: 30 days, the 1st on a Sunday. */
const ENTRIES: Readonly<Record<number, Entry>> = {
  1: { name: "cal.salary", agorot: 1_240_000, plus: true, state: "done" },
  2: { name: "cal.rent", agorot: 420_000, state: "done" },
  8: { name: "cal.internet", agorot: 9_900, state: "done" },
  10: { name: "cal.music", agorot: 2_390, state: "done" },
  15: { name: "cal.electricity", agorot: 34_200, state: "due" },
  20: { name: "cal.phone", agorot: 5_900, state: "open" },
  28: { name: "cal.dani", agorot: 25_000, plus: true, state: "open" },
};
const TODAY = 13;
const DAYS = 30;

const tick = raw('<svg class="tick" viewBox="0 0 16 16"><path d="M3 8.5l3.2 3.2L13 4.8" pathLength="1"/></svg>');
const ring = raw('<svg class="ring" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15.5" pathLength="1"/></svg>');

function day(lang: Lang, number: number): Html {
  const entry = ENTRIES[number];
  const today = number === TODAY;
  const state = entry ? `${entry.state} d${number}` : today ? "today" : "";
  return html`<div class="day ${state}"><span class="num">${number}${today && ring}</span>${
    entry &&
    html`<span class="what">${t(lang, entry.name)}</span><span class="sum">${ltr(`${entry.plus ? "+" : ""}${formatIls(entry.agorot)}`)}</span>${
      entry.state === "done" ? tick : html`<span class="dot"></span>`
    }`
  }</div>`;
}

export function calendar(lang: Lang): Html {
  const weekdays = plain(lang, "cal.weekdays")
    .split(" ")
    .map((name) => html`<span>${name}</span>`);
  const days = Array.from({ length: DAYS }, (_value, index) => day(lang, index + 1));
  const blanks = Array.from({ length: (7 - (DAYS % 7)) % 7 }, () => html`<div class="day"></div>`);
  return html`<div class="cal" role="img" aria-label="${plain(lang, "cal.alt")}">
<div class="cal-page" aria-hidden="true">
<span class="hoop one"></span><span class="hoop two"></span>
<div class="cal-band">${t(lang, "cal.title")}</div>
<div class="weekdays">${weekdays}</div>
<div class="days">${days}${blanks}
<span class="trail"></span>
<span class="pointer"></span>
<div class="note"><span class="note-mark">${mark}</span><p><strong>${t(lang, "cal.due")}</strong><span>${t(lang, "cal.open")}</span></p></div>
</div>
</div>
</div>`;
}
