import { describe, expect, it } from "vitest";
import { LANGS, TEXTS } from "../src/i18n.js";

const tokensOf = (text: string): string[] => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? "").sort();

describe("texts", () => {
  const keys = Object.keys(TEXTS.en).sort();

  it("has the same keys and tokens in three languages, none empty", () => {
    for (const lang of LANGS) {
      expect(Object.keys(TEXTS[lang]).sort()).toEqual(keys);
      for (const key of keys) {
        expect(TEXTS[lang][key]?.trim(), `${lang} ${key}`).toBeTruthy();
        expect(tokensOf(TEXTS[lang][key] ?? ""), `${lang} ${key}`).toEqual(tokensOf(TEXTS.en[key] ?? ""));
      }
    }
  });

  it("keeps prices out of the text files", () => {
    for (const lang of LANGS) expect(Object.values(TEXTS[lang]).join(" ")).not.toContain("₪");
  });
});
