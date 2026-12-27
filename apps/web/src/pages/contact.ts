import { html, type Html } from "../html.js";
import { t } from "../i18n.js";
import { ltr, mail, pageUrl, type Context } from "../parts.js";

export function contact({ lang, settings }: Context): Html {
  return html`<div class="wrap narrow page-head contact">
<h1>${t(lang, "contact.h1")}</h1>
<p class="lead">${t(lang, "contact.lead")}</p>
<p class="big-mail">${mail(settings.contactEmail)}</p>
<p>${t(lang, "contact.safe")}</p>
<p>${t(lang, "contact.inApp")}</p>
<p>${t(lang, "contact.privacyMail", { privacyEmail: mail(settings.legal.email) })}</p>
${settings.phone !== "" && html`<p>${t(lang, "contact.phone", { phone: html`<a href="tel:${settings.phone.replace(/[ -]/g, "")}">${ltr(settings.phone)}</a>` })}</p>`}
<p class="small">${t(lang, "contact.use")}<br><a class="more" href="${pageUrl(lang, "privacy")}">${t(lang, "nav.privacy")}</a></p>
</div>`;
}
