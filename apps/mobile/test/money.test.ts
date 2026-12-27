import { describe, expect, it } from "vitest";
import { normalizeDigits, parseAmountToAgorot } from "../src/lib/money";
import { parseSms } from "../src/lib/sms";

describe("typed amounts", () => {
  it.each([
    ["120", 12_000],
    ["١٢٠", 12_000],
    ["۱۲۰", 12_000],
    ["1,200", 120_000],
    ["1,200.50", 120_050],
    ["1,5", 150],
    ["1200,50", 120_050],
    ["١٬٢٠٠٫٥٠", 120_050],
    ["1،200", 120_000],
    ["20,000,000", 2_000_000_000],
  ])("reads %s", (text, agorot) => {
    expect(parseAmountToAgorot(text)).toBe(agorot);
  });

  it.each(["1.200", "1,2345", "12,00,000", "0,500", "1.200,50", "1,200,5", "١٬٢", "-5", "0", "20,000,001"])(
    "refuses %s",
    (text) => {
      expect(parseAmountToAgorot(text)).toBeNull();
    },
  );

  it("turns Arabic digits into 0-9 and drops direction marks", () => {
    expect(normalizeDigits("\u200f١٢٣\u2066۴۵۶\u2069")).toBe("123456");
  });
});

describe("amounts in bank messages", () => {
  it.each(["خصم ١٢٠ شيكل عند المتجر", "تم الدفع ١٢٠ شيقل"])("reads Arabic digits: %s", (text) => {
    expect(parseSms(text)?.amountAgorot).toBe(12_000);
  });

  it.each(["١٬٢٠٠ شيكل", "חויבת ב-1,200 ש\"ח.", "Paid ILS 1,200."])("reads one thousand two hundred: %s", (text) => {
    expect(parseSms(text)?.amountAgorot).toBe(120_000);
  });

  it.each([
    "סכום 45.90 ₪ 27/12/2026",
    "סכום 45.90 ₪ 27.12.2026",
    "₪45.90 27/12",
  ])("reads the amount and not the date after the sign: %s", (text) => {
    expect(parseSms(text)?.amountAgorot).toBe(4_590);
  });

  it("never turns an unclear amount into a smaller one", () => {
    expect(parseSms("Paid ILS 1.200,50 at Shop")).toBeNull();
    expect(parseSms("חויבת 1,2345 ש\"ח")).toBeNull();
  });
});
