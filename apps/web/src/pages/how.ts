import { html, type Html } from "../html.js";
import { plain, t, type TextKey } from "../i18n.js";
import { phone, stores, type Context, type Screen } from "../parts.js";

const STEPS = ["1", "2", "3", "4", "5"] as const;
const PICTURES: Partial<Record<(typeof STEPS)[number], [Screen, TextKey]>> = {
  "2": ["home", "img.home"],
  "4": ["plan", "img.plan"],
  "5": ["bills", "img.bills"],
};

export function how(context: Context): Html {
  const { lang } = context;
  const steps = STEPS.map((step) => {
    const picture = PICTURES[step];
    return html`<li class="step"><span class="number" aria-hidden="true">${step}</span><div class="step-text"><h2>${t(lang, `how.${step}.h`)}</h2><p>${t(lang, `how.${step}.text`)}</p></div>${
      picture && phone(context, picture[0], lang, plain(lang, picture[1]), { kind: "step-phone" })
    }</li>`;
  });
  return html`<div class="wrap page-head"><h1>${t(lang, "how.h1")}</h1><p class="lead text">${t(lang, "how.lead")}</p></div>
<div class="wrap section"><ol class="steps">${steps}</ol></div>
<section class="section">
<div class="wrap"><div class="reading"><h2>${t(lang, "how.need.h")}</h2><p class="lead">${t(lang, "how.need.text")}</p>${stores(context)}</div></div>
</section>`;
}
