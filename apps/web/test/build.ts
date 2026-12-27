/** Builds the site into a temporary folder and reads it back. */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LANGS, type Lang } from "../src/i18n.js";
import { PRICING, type Pricing } from "../src/pricing.js";
import { loadSettings } from "../src/settings.js";
import { buildSite } from "../src/site.js";

export interface Built {
  files: string[];
  read: (path: string) => string;
  remove: () => void;
}

export function build(env: Record<string, string> = {}, pricing: Pricing = PRICING): Built {
  const out = mkdtempSync(join(tmpdir(), "web-"));
  const files = buildSite(loadSettings(env, pricing), out, pricing);
  return { files, read: (path) => readFileSync(join(out, path), "utf8"), remove: () => rmSync(out, { recursive: true, force: true }) };
}

export const SLUGS = ["", "features", "how-it-works", "pricing", "about", "faq", "contact", "privacy", "terms", "accessibility", "delete-account"] as const;
export const LEGAL = ["privacy", "terms", "accessibility", "delete-account"] as const;
export const pathOf = (lang: Lang, slug: string): string => `${lang}/${slug === "" ? "" : `${slug}/`}index.html`;
export const PAGE_PATHS = LANGS.flatMap((lang) => SLUGS.map((slug) => pathOf(lang, slug)));

/** What a reader sees: no head and no tags. */
export const visible = (page: string): string => page.replace(/<head>[\s\S]*<\/head>/, "").replace(/<[^>]*>/g, " ");
