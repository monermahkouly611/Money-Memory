import { html, type Html } from "../html.js";
import { t } from "../i18n.js";
import { question, type Context, type Question } from "../parts.js";

const ALL: readonly Question[] = ["bank", "when", "cost", "data", "remind", "left", "ai", "who", "advice", "delete"];

export function faq(context: Context): Html {
  const items = ALL.map((id, index) => question(context, id, { open: index === 0, level: 2 }));
  return html`<div class="wrap narrow page-head"><h1>${t(context.lang, "faq.h1")}</h1><div class="questions">${items}</div></div>`;
}
