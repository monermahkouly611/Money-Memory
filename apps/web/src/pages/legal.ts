/** The four legal pages. Their text is the one the server publishes, from packages/shared. */
import { DOCS, escapeHtml, renderLegalBlocks, UI_TEXT, type DocKey, type Lang as LegalLang } from "@money-memory/shared/legal";
import { html, raw, type Html } from "../html.js";
import { plain, t, type Lang, type TextKey } from "../i18n.js";
import { ltr, mail, orNotSet, type Context } from "../parts.js";

/** The texts exist in Hebrew and English. Arabic pages show the Hebrew one, which prevails. */
const textLang = (lang: Lang): LegalLang => (lang === "en" ? "en" : "he");
const NAV: Record<DocKey, TextKey> = { privacy: "nav.privacy", terms: "nav.terms", accessibility: "nav.accessibility", "delete-account": "nav.delete" };

export const legalTitle = (lang: Lang, doc: DocKey): string => (lang === "ar" ? plain(lang, NAV[doc]) : DOCS[doc][lang].title);

function versionLine({ lang, settings }: Context, doc: DocKey): Html | false {
  // How to delete an account is not a document that people accept, so it has no version or date.
  if (doc === "delete-account") return false;
  const ui = UI_TEXT[textLang(lang)];
  const version = doc === "terms" ? settings.termsVersion : doc === "privacy" ? settings.privacyVersion : "";
  return html`<p class="small">${version !== "" && html`${ui.version}: ${ltr(version)} · `}${ui.effective}: ${ltr(orNotSet(settings.legal.effectiveDate))}</p>`;
}

function note({ lang, settings }: Context, doc: DocKey): Html | false {
  if (doc === "terms") return false;
  if (doc === "delete-account") return html`<div class="notice"><p>${t(lang, "legal.delete.lead", { privacyEmail: mail(settings.legal.email) })}</p></div>`;
  return html`<div class="notice"><h2>${t(lang, "legal.site.h")}</h2><p>${t(lang, `legal.site.${doc}`)}</p></div>`;
}

export function legal(doc: DocKey): (context: Context) => Html {
  return (context) => {
    const { lang, settings } = context;
    let blocks = renderLegalBlocks(doc, textLang(lang), settings.legal);
    const email = escapeHtml(settings.legal.email);
    // An address keeps its left-to-right order inside Hebrew sentences.
    if (email !== "") blocks = blocks.split(email).join(`<bdi dir="ltr">${email}</bdi>`);
    const version = versionLine(context, doc);
    const language = t(lang, "legal.language");
    const body =
      lang === "ar"
        ? html`<p class="notice">${language}</p>${note(context, doc)}<article lang="he" dir="rtl">${version}${raw(blocks)}</article>`
        : html`${version}${note(context, doc)}<article>${raw(blocks)}</article><p class="small">${language}</p>`;
    return html`<div class="wrap narrow page-head legal"><h1>${legalTitle(lang, doc)}</h1>${body}</div>`;
  };
}
