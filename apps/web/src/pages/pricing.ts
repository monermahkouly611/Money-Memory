import { html, raw, type Html } from "../html.js";
import { plain, t, type Lang } from "../i18n.js";
import { mail, money, moneyTokens, pageUrl, plannedTag, type Context } from "../parts.js";
import { undecidedRows, type Cell, type Row } from "../pricing.js";

function payChoice(lang: Lang): Html {
  const option = (id: "month" | "year", key: "pricing.monthly" | "pricing.yearly"): Html =>
    html`<label><input type="radio" name="pay" id="pay-${id}"${raw(id === "month" ? " checked" : "")}><span>${t(lang, key)}</span></label>`;
  return html`<fieldset class="switch"><legend class="sr">${t(lang, "pricing.switch")}</legend>${option("month", "pricing.monthly")}${option("year", "pricing.yearly")}</fieldset>`;
}

function columns({ lang, settings, pricing }: Context): Html {
  const amounts = moneyTokens(pricing);
  const head = (key: "pricing.free" | "pricing.pro" | "pricing.business", planned: boolean): Html =>
    html`<div class="plan-head"><h2>${t(lang, key)}</h2>${planned && plannedTag(lang)}</div>`;
  const action = settings.sales
    ? html`<p class="action"><a class="btn" href="${settings.checkoutUrl}" rel="noopener">${t(lang, "pricing.subscribe")}</a></p>`
    : html`<p class="action not-yet">${t(lang, "pricing.notYet")}</p>`;
  return html`<div class="sheet">
<div class="plan">${head("pricing.free", false)}<div class="plan-body">
<p class="price"><strong>${money(0)}</strong></p>
<p class="muted">${t(lang, "pricing.freeFor")}</p>
</div></div>
<div class="plan pro">${head("pricing.pro", !settings.sales)}<div class="plan-body">
<div class="swap">
<div class="by-month"><p class="price"><strong>${money(pricing.monthlyAgorot)}</strong> <span>${t(lang, "pricing.perMonth")}</span></p></div>
<div class="by-year"><p class="price"><strong>${money(pricing.yearlyAgorot)}</strong> <span>${t(lang, "pricing.perYear")}</span></p><p class="small">${t(lang, "pricing.yearlyNote", amounts)}</p></div>
</div>
<p class="small">${t(lang, "pricing.vat")}</p>
<p class="muted">${t(lang, "pricing.proFor")}</p>
${action}
</div></div>
<div class="plan">${head("pricing.business", true)}<div class="plan-body">
<p class="price"><strong class="words">${t(lang, "pricing.businessPrice")}</strong></p>
<p class="muted">${t(lang, "pricing.businessFor")}</p>
<p class="action"><a class="more" href="${pageUrl(lang, "contact")}">${t(lang, "pricing.businessCta")}</a></p>
</div></div>
</div>`;
}

function table({ lang, settings, pricing }: Context): Html {
  const word = (cell: Cell): Html => t(lang, `pricing.${cell}`);
  const value = (row: Row, cell: Cell): Html =>
    html`<td role="cell" class="${cell === "no" ? "none" : ""}">${word(cell)}${row.planned === true && cell !== "no" && html` ${plannedTag(lang)}`}</td>`;
  const rows = pricing.rows.map(
    (row) =>
      html`<tr role="row"><th scope="row" role="rowheader">${t(lang, `pricing.row.${row.key}` as "pricing.row.track")}</th>${value(row, row.free)}${value(row, row.pro)}${value(row, row.business)}</tr>`,
  );
  const off = !settings.sales;
  const heading = t(lang, `pricing.table.h.${off ? "off" : "on"}`);
  return html`<section class="section">
<div class="wrap">
<h2 id="table-heading">${heading}</h2>
${off && html`<p class="lead">${t(lang, "pricing.table.today")}</p>`}
<div class="table-box" role="region" aria-labelledby="table-heading" tabindex="0">
<table role="table">
<caption class="sr">${heading}</caption>
<thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">${t(lang, "pricing.table.feature")}</th><th scope="col" role="columnheader">${t(lang, "pricing.free")}</th><th scope="col" role="columnheader" class="pro">${t(lang, "pricing.pro")}${off && html` ${plannedTag(lang)}`}</th><th scope="col" role="columnheader">${t(lang, "pricing.business")} ${plannedTag(lang)}</th></tr></thead>
<tbody role="rowgroup">${rows}</tbody>
</table>
</div>
${undecidedRows(pricing).length > 0 && html`<p class="small">${t(lang, "pricing.table.note")}</p>`}
</div>
</section>`;
}

export function pricingPage(context: Context): Html {
  const { lang, settings } = context;
  const sales = settings.sales ? "on" : "off";
  return html`<div class="wrap page-head"><h1>${t(lang, "pricing.h1")}</h1><p class="lead text">${t(lang, `pricing.lead.${sales}`)}</p></div>
<div class="wrap plans" aria-label="${plain(lang, "pricing.h1")}" role="group">
${payChoice(lang)}
${columns(context)}
</div>
${table(context)}
<section class="section">
<div class="wrap"><div class="reading">
<h2>${t(lang, "pricing.bill.h")}</h2>
<div class="billing">
<h3>${t(lang, "pricing.renew.q")}</h3><p>${t(lang, `pricing.renew.${sales}`)}</p>
<h3>${t(lang, "pricing.cancel.q")}</h3><p>${t(lang, `pricing.cancel.${sales}`, settings.sales ? { contactEmail: mail(settings.contactEmail) } : {})}</p>
<h3>${t(lang, "pricing.keep.q")}</h3><p>${t(lang, "pricing.keep.a")}</p>
</div>
</div></div>
</section>`;
}
