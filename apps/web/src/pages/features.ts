import { html, type Html } from "../html.js";
import { t, type TextKey } from "../i18n.js";
import { beside, plannedTag, type Context, type Screen } from "../parts.js";

const GROUPS: ReadonlyArray<{ id: "day" | "due" | "know" | "plan"; items: readonly string[]; screen: Screen; alt: TextKey }> = [
  { id: "day", items: ["add", "paste", "history"], screen: "home", alt: "img.home" },
  { id: "due", items: ["remind", "repeat", "plan"], screen: "bills", alt: "img.bills" },
  { id: "know", items: ["left", "afford", "check"], screen: "forecast", alt: "img.forecast" },
  { id: "plan", items: ["limits", "goals"], screen: "plan", alt: "img.plan" },
];

export function features(context: Context): Html {
  const { lang } = context;
  const groups = GROUPS.map((group, index) => {
    const items = group.items.map((item) => {
      const key = `features.${group.id}.${item}` as TextKey;
      return html`<li><h3>${t(lang, key)}</h3><p class="muted">${t(lang, `${key}Text` as TextKey)}</p></li>`;
    });
    const note = group.id === "know" && html`<p class="small">${t(lang, "common.estimate")}</p>`;
    const content = html`<h2>${t(lang, `features.${group.id}.h`)}</h2><ul class="lines">${items}</ul>${note}`;
    return beside(context, content, group.screen, group.alt, index % 2 === 1);
  });
  const next = (["ai", "reports", "business"] as const).map(
    (id) => html`<li><span>${t(lang, `features.next.${id}`)}</span>${plannedTag(lang)}</li>`,
  );
  const ask = html`<h2>${t(lang, "features.ask.h")}</h2><p class="lead">${t(lang, "features.ask.text")}</p>`;
  return html`<div class="wrap page-head"><h1>${t(lang, "features.h1")}</h1><p class="lead text">${t(lang, "features.lead")}</p></div>
${groups}
${beside(context, ask, "assistant", "img.assistant", false)}
<section class="section">
<div class="wrap"><div class="reading"><h2>${t(lang, "features.yours.h")}</h2><p class="lead">${t(lang, "features.yours.text")}</p></div></div>
</section>
<section class="section">
<div class="wrap"><div class="later reading">
<h2>${t(lang, "features.next.h")}</h2>
<p class="muted">${t(lang, "features.next.text")}</p>
<ul>${next}</ul>
</div></div>
</section>`;
}
