import { describe, expect, it } from "vitest";
import { amountInQuestion, detectIntent, SUGGESTED } from "../src/lib/questions";
import ar from "../src/i18n/ar.json";
import en from "../src/i18n/en.json";
import he from "../src/i18n/he.json";

describe("assistant questions", () => {
  it.each([["en", en], ["he", he], ["ar", ar]] as const)("understands its own suggested questions when typed (%s)", (_code, dict) => {
    const texts: Record<string, string> = dict;
    const wrong = SUGGESTED.filter((intent) => detectIntent(texts[`assistant.q.${intent}`] ?? "") !== intent);
    expect(wrong).toEqual([]);
  });
  it("reads the price", () => {
    expect(detectIntent("can I afford 1,200?")).toBe("afford");
    expect(amountInQuestion("can I afford 1,200?")).toBe(120_000);
    expect(amountInQuestion("אפשר להרשות לעצמי 59.90")).toBe(5_990);
    expect(amountInQuestion("can I afford it?")).toBeNull();
    expect(amountInQuestion("what if I spend 1,200, or not")).toBe(120_000);
    expect(amountInQuestion("هل أستطيع شراء شيء بـ ١٬٢٠٠؟")).toBe(120_000);
    expect(amountInQuestion("can I afford 1.200?")).toBeNull();
  });
});
