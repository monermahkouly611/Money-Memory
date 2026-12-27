/** Fills and escapes the legal texts. The API and the website both print them through this file. */
import { DOCS, type DocKey, type Lang } from "./index.js";

export interface LegalDetails {
  name: string;
  id: string;
  address: string;
  email: string;
  emailProvider: string;
  effectiveDate: string;
}

export const NOT_SET = "[not set]";

export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Replaces {tokens} with escaped business details. Unknown tokens are left as they are. */
function fill(text: string, legal: LegalDetails): string {
  const values: Record<string, string> = {
    legalName: legal.name,
    legalId: legal.id,
    legalAddress: legal.address,
    privacyEmail: legal.email,
    emailProvider: legal.emailProvider,
    effectiveDate: legal.effectiveDate,
  };
  return escapeHtml(text).replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    if (value === undefined) return match;
    return escapeHtml(value.length > 0 ? value : NOT_SET);
  });
}

/** The sections of one document as HTML, without any page around them. */
export function renderLegalBlocks(doc: DocKey, lang: Lang, details: LegalDetails): string {
  return DOCS[doc][lang].blocks
    .map((block) => {
      const paragraphs = (block.paragraphs ?? []).map((p) => `<p>${fill(p, details)}</p>`).join("");
      const items =
        block.items && block.items.length > 0
          ? `<ul>${block.items.map((item) => `<li>${fill(item, details)}</li>`).join("")}</ul>`
          : "";
      return `<section><h2>${escapeHtml(block.heading)}</h2>${items}${paragraphs}</section>`;
    })
    .join("");
}
