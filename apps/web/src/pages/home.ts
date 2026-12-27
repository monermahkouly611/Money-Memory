import { calendar } from "../calendar.js";
import { html, type Html } from "../html.js";
import { LANGS, plain, t, type Lang, type TextKey } from "../i18n.js";
import { moneyTokens, pageUrl, phone, question, stores, type Context, type Screen } from "../parts.js";

const SIX = ["track", "bills", "debts", "subs", "budget", "goals"] as const;
const NOT = ["bank", "move", "sell", "lock"] as const;
const FIRST_QUESTIONS = ["bank", "when", "cost", "data"] as const;

function hero(context: Context): Html {
  const { lang } = context;
  return html`<section class="hero deep">
<div class="wrap hero-grid">
<div class="hero-text">
<h1>${t(lang, "home.h1")}</h1>
<p class="lead">${t(lang, "home.lead")}</p>
${stores(context)}
<div class="actions"><a class="btn" href="${pageUrl(lang, "how-it-works")}">${t(lang, "home.ctaHow")}</a><a class="more" href="${pageUrl(lang, "pricing")}">${t(lang, "home.ctaPricing")}</a></div>
</div>
<div class="hero-art">
${calendar(lang)}
<p class="example">${t(lang, "common.example")}</p>
${phone(context, "home", lang, plain(lang, "img.home"), { eager: true, kind: "hero-phone" })}
</div>
</div>
</section>`;
}

/** Text on one side, a picture of the app on a soft block that reaches the edge of the page on its side. */
function shown(context: Context, screen: Screen, heading: TextKey, text: Html, alt: TextKey, flip: boolean, after?: Html): Html {
  const { lang } = context;
  return html`<section class="section shown${flip ? " flip" : ""}">
<div class="wrap split">
<div class="text"><h2>${t(lang, heading)}</h2>${text}${after}</div>
<div class="stage">${phone(context, screen, lang, plain(lang, alt))}</div>
</div>
</section>`;
}

function languagesSection(context: Context): Html {
  const { lang } = context;
  const [before, after] = LANGS.filter((other) => other !== lang) as [Lang, Lang];
  const name: Record<Lang, string> = { he: "עברית", ar: "العربية", en: "English" };
  const one = (other: Lang, kind: string): Html | false => phone(context, "home", other, `${name[other]}: ${plain(lang, "img.home")}`, { kind });
  return html`<section class="section trio-section">
<div class="wrap">
<div class="centred"><h2>${t(lang, "home.lang.h")}</h2><p class="lead">${t(lang, "home.lang.text")}</p></div>
<div class="trio">${one(before, "side first")}${one(lang, "middle")}${one(after, "side last")}</div>
</div>
</section>`;
}

export function home(context: Context): Html {
  const { lang, settings, pricing } = context;
  const amounts = moneyTokens(pricing);
  const sales = settings.sales ? "on" : "off";
  const six = SIX.map(
    (id) => html`<li><h3>${t(lang, `home.one.${id}`)}</h3><p class="muted">${t(lang, `home.one.${id}Text`)}</p></li>`,
  );
  const not = NOT.map(
    (id) => html`<li><h3>${t(lang, `home.not.${id}`)}</h3><p class="muted">${t(lang, `home.not.${id}Text`)}</p></li>`,
  );
  return html`${hero(context)}
<section class="section one">
<div class="wrap columns">
<div><h2 class="stay">${t(lang, "home.one.h")}</h2></div>
<ul class="lines">${six}</ul>
</div>
</section>
${shown(context, "bills", "home.remind.h", html`<p class="lead">${t(lang, "home.remind.text")}</p>`, "img.bills", false)}
${shown(context, "forecast", "home.left.h", html`<p class="lead">${t(lang, "home.left.text")}</p>`, "img.forecast", true, html`<p class="small">${t(lang, "common.estimate")}</p>`)}
${shown(context, "subs", "home.subs.h", html`<p class="lead">${t(lang, "home.subs.text", amounts)}</p>`, "img.subs", false)}
${languagesSection(context)}
<section class="section not">
<div class="wrap">
<h2>${t(lang, "home.not.h")}</h2>
<ul class="statements">${not}</ul>
</div>
</section>
<section class="section price-line">
<div class="wrap">
<h2>${t(lang, `home.price.h.${sales}`, amounts)}</h2>
<p class="lead text">${t(lang, `home.price.${sales}`, amounts)}</p>
<p><a class="more" href="${pageUrl(lang, "pricing")}">${t(lang, "home.price.cta")}</a></p>
</div>
</section>
<section class="section">
<div class="wrap narrow">
<h2>${t(lang, "home.faq.h")}</h2>
<div class="questions">${FIRST_QUESTIONS.map((id) => question(context, id))}</div>
<p><a class="more" href="${pageUrl(lang, "faq")}">${t(lang, "home.faq.all")}</a></p>
</div>
</section>
<section class="closing deep">
<div class="wrap">
<h2>${t(lang, "home.end.h")}</h2>
${stores(context)}
<p><a class="more" href="${pageUrl(lang, "contact")}">${t(lang, "nav.contact")}</a></p>
${settings.sales && html`<p><a href="${settings.cancelUrl}" rel="noopener">${t(lang, "footer.cancel")}</a></p>`}
</div>
</section>`;
}

