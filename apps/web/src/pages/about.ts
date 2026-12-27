import { html, type Html } from "../html.js";
import { t } from "../i18n.js";
import { detail, hasStore, ltr, orNotSet, type Context } from "../parts.js";

export function about(context: Context): Html {
  const { lang, settings } = context;
  const rules = (["1", "2", "3"] as const).map(
    (id) => html`<li><h3>${t(lang, `about.rules.${id}`)}</h3><p class="muted">${t(lang, `about.rules.${id}Text`)}</p></li>`,
  );
  const who = {
    legalName: detail(settings.legal.name),
    legalId: ltr(orNotSet(settings.legal.id)),
    legalAddress: detail(settings.legal.address),
  };
  return html`<div class="wrap narrow page-head"><h1>${t(lang, "about.h1")}</h1><p class="lead">${t(lang, "about.text1")}</p><p class="lead">${t(lang, "about.text2")}</p></div>
<section class="section"><div class="wrap narrow"><h2>${t(lang, "about.rules.h")}</h2><ul class="lines">${rules}</ul></div></section>
<section class="section"><div class="wrap narrow"><h2>${t(lang, "about.now.h")}</h2><p>${t(lang, hasStore(settings) ? "about.now.on" : "about.now.off")}</p></div></section>
<section class="section"><div class="wrap narrow"><h2>${t(lang, "about.who.h")}</h2><p>${t(lang, "about.who.text", who)}</p></div></section>`;
}
