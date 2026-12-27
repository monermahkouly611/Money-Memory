/** Writes the whole website into a folder and returns the files it wrote, relative to that folder. */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Settings } from "./settings.js";

/** The page's content policy. The host adds `frame-ancestors`, which a meta tag cannot set (see HEADERS). */
export const CSP = "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'";

/** The headers the website host has to send. The preview server sends the same ones. */
export const HEADERS: Record<string, string> = {
  "Content-Security-Policy": `${CSP}; frame-ancestors 'none'`,
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export function buildSite(settings: Settings, outDir: string): string[] {
  const files: string[] = [];
  const write = (path: string, content: string | Uint8Array): void => {
    const target = join(outDir, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
    files.push(path);
  };
  const robots = settings.env === "production" ? `User-agent: *\nAllow: /\nSitemap: ${settings.siteUrl}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n";
  write("robots.txt", robots);
  return files;
}
