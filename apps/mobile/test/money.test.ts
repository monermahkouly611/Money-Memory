import { describe, expect, it } from "vitest";
import { normalizeDigits, parseAmountToAgorot } from "../src/lib/money";
import { detectIntent } from "../src/lib/questions";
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

  it.each(["סכום 45.90 ₪ 27.12", "45.90 ₪ 27.12 בבית עסק", "45.90 ILS 27.12.26"])(
    "prefers the number before the sign over a dotted date after it: %s",
    (text) => {
      expect(parseSms(text)?.amountAgorot).toBe(4_590);
    },
  );

  it.each([
    ["בכרטיס 1234 ₪45.90", 4_590],
    ["27.12 ₪45.90", 4_590],
    ["₪45.90, balance 5,000 ש\"ח", 4_590],
    ["₪27.12", 2_712],
  ])("still reads the amount after the sign: %s", (text, agorot) => {
    expect(parseSms(text)?.amountAgorot).toBe(agorot);
  });

  it.each(["₪1.200,50 ... balance 5,000 ש\"ח", "חויבת 1,2345 ש\"ח, יתרה 100 ש\"ח"])(
    "does not take another amount when the first one is unclear: %s",
    (text) => {
      expect(parseSms(text)).toBeNull();
    },
  );

  it.each<[string, number | null]>([
    ["card 1234 ₪12.11", null],
    ["חויבת 1500₪ 3 תשלומים", 150_000],
    ["חויב 5000 ₪ 1234", null],
    ["27.12 ₪12.11", null],
    ["1500 ₪ 27.12.26", 150_000],
    ["45.90 ₪ 27.12", 4_590],
    ["card 1234 ₪45.90", 4_590],
  ])("reads card digits and dates around the sign: %s", (text, agorot) => {
    expect(parseSms(text)?.amountAgorot ?? null).toBe(agorot);
  });

  it.each<[string, number | null]>([
    ["27/12/26 14:30 ₪45.90", 4_590],
    ["14:30 NIS 45.90", 4_590],
    ["Cafe 65 ₪45.90", 4_590],
    ["Cafe 65 NIS 45.90", null],
    ["Cafe 65 ₪12.10", null],
    ["סכום:45.90 ₪", 4_590],
    ["45 NIS 3 payments", 4_500],
    ["חויבת 1500₪ 3 תשלומים", 150_000],
    ["45.90 ₪ 27.12", 4_590],
  ])("is not misled by a time or another number before the sign: %s", (text, agorot) => {
    expect(parseSms(text)?.amountAgorot ?? null).toBe(agorot);
  });
});

describe("the word early", () => {
  it("does not turn a spending question into the how-to", () => {
    expect(detectIntent("what did I spend in early December")).toBe("spending");
  });
});
