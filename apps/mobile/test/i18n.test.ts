import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import ar from "../src/i18n/ar.json";
import en from "../src/i18n/en.json";
import he from "../src/i18n/he.json";

const all: Record<string, Record<string, string>> = { he, ar, en };
const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sources(path) : /\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("translations", () => {
  it.each(["he", "ar"])("%s has the same keys and placeholders as English", (code) => {
    const other = all[code] ?? {};
    expect(Object.keys(other).sort()).toEqual(Object.keys(en).sort());
    for (const [key, text] of Object.entries(en)) expect(`${key} ${holes(other[key] ?? "")}`).toBe(`${key} ${holes(text)}`);
  });

  it("every key written in the code exists", () => {
    const missing = sources(join(__dirname, "../src")).flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(/\bt\(\s*"([^"]+)"/g)].map((m) => m[1] ?? "").filter((key) => !(key in en)),
    );
    expect(missing).toEqual([]);
  });
});
