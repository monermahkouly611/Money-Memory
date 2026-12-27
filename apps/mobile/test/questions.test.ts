import { describe, expect, it } from "vitest";
import ar from "../src/i18n/ar.json";
import en from "../src/i18n/en.json";
import he from "../src/i18n/he.json";
import { amountInQuestion, classify, cleanText, detectIntent, namesOtherPeriod, SUGGESTED, type Intent } from "../src/lib/questions";

const DICTS = [["en", en], ["he", he], ["ar", ar]] as const;

describe("suggested questions", () => {
  it.each(DICTS)("each has a text in %s and is understood when typed", (_code, dict) => {
    const texts: Record<string, string> = dict;
    for (const intent of SUGGESTED) {
      const text = texts[`assistant.q.${intent}`];
      expect(text, intent).toBeTruthy();
      expect([intent, detectIntent(text ?? "")]).toEqual([intent, intent]);
    }
  });
});

describe("free wording", () => {
  it.each<[Intent, string]>([
    ["rising", "what got more expensive"], ["rising", "מה התייקר"], ["rising", "وين زادت مصاريفي"],
    ["saveAmount", "can I put aside 500 this month"], ["saveAmount", "אני יכול לשים בצד 500 החודש"], ["saveAmount", "بقدر أوفر 500 هالشهر"],
    ["due", "payments in the next 7 days"], ["due", "תשלומים ב-7 הימים הקרובים"], ["due", "الدفعات خلال 7 أيام"],
    ["nextWeek", "bills next week"], ["nextWeek", "כמה אשלם בשבוע הבא"], ["nextWeek", "شو لازم أدفع الأسبوع الجاي"],
    ["subsYear", "yearly cost of my subscriptions"], ["subsYear", "עלות מנויים שנתית"], ["subsYear", "كم بدفع اشتراكات بالسنة"],
    ["limits", "suggest a budget"], ["limits", "תציע לי תקציב"], ["limits", "اقترح ميزانية"],
  ])("%s: %s", (intent, text) => {
    expect(classify(text)).toEqual({ kind: "match", intent });
  });

  // Phrases the earlier keyword lists understood.
  it.each<[Intent, string]>([
    ["afford", "can i buy a phone"], ["afford", "אפשר לקנות טלפון"], ["save", "how can I save"], ["save", "where can I cut down"],
    ["left", "what remains"], ["left", "כמה כסף נשאר"], ["today", "today"], ["iOwe", "my debts"], ["subs", "netflix"],
    ["goals", "saved for my goal"], ["owed", "debt"], ["budget", "my limit"], ["due", "overdue"], ["due", "what do I need to pay"],
    ["due", "upcoming bills"], ["spending", "where did it go"], ["spending", "expenses by category"], ["spending", "פירוט הוצאות"],
  ])("still %s: %s", (intent, text) => {
    expect(detectIntent(text)).toBe(intent);
  });

  it.each(["what is the weather", "calculate tax", "I want a refund", "מה מזג האוויר", "ما حالة الطقس", ""])("does not know: %s", (text) => {
    expect(classify(text)).toEqual({ kind: "unknown", nearest: ["left", "due", "spending"] });
  });

  it.each<[Intent, string]>([
    ["iOwe", "כמה חובות יש לי"], ["iOwe", "how much debt do I have"], ["iOwe", "هل علي ديون"],
    ["afford", "can I spend 300 today"], ["afford", "can I spend 300"],
    ["rising", "אילו הוצאות עלו"], ["howPayEarly", "كيف أدفع فاتورة مبكرا"], ["howAddBill", "איך מוסיפים תשלום"],
  ])("reads the direction and the verb, %s: %s", (intent, text) => {
    expect(classify(text)).toEqual({ kind: "match", intent });
  });

  it.each(["how do I delete a bill", "איך מוחקים חשבון", "كيف أحذف فاتورة"])("does not answer about deleting: %s", (text) => {
    expect(["unsure", "unknown"]).toContain(classify(text).kind);
  });

  it("never guesses between two equal types", () => {
    expect(classify("netflix budget")).toMatchObject({ kind: "unsure" });
    expect(classify("netflix budget")).toHaveProperty("nearest", expect.arrayContaining(["subs", "budget"]));
  });

  it("cleans Arabic spelling and stretching", () => {
    expect(cleanText("أُدْفَــع إلى فاتورةٍ؟")).toBe("ادفع الي فاتوره");
  });
});

describe("the amount in a question", () => {
  it("keeps thousands and shekel marks", () => {
    expect(amountInQuestion("Can I save 1,000 this month?")).toBe(100_000);
    expect(amountInQuestion("אפשר לחסוך 1,000 ש״ח עד 27/12?")).toBe(100_000);
    expect(amountInQuestion("in 2 months can I spend ₪300")).toBe(30_000);
    expect(amountInQuestion("بقدر أوفر 500 شيكل خلال 3 أشهر")).toBe(50_000);
  });

  it.each([
    "can I afford 5k", "אפשר לחסוך 2 אלף", "بقدر أوفر 2 ألف", "can I save in 3 months", "save 10% of my salary",
    "can I afford 5 k", "1 million", "save 10 %", "over 2weeks", "3-month plan", "לחסוך 10 אחוז", "בעוד 3 חודשים", "خلال 3 أشهر", "بعد ٢ سنة",
  ])("is not money: %s", (text) => {
    expect(amountInQuestion(text)).toBeNull();
  });

  it.each([
    ["can I save 500 in 3 months", 50_000],
    ["אפשר לחסוך 700 שח תוך 2 שבועות", 70_000],
    ["5 or 300 שח", 30_000],
    ["5 or 300 ש''ח", 30_000],
    ["5 or ILS 300", 30_000],
    ["5 or 300 ILS", 30_000],
    ["I have 500. Year end?", 50_000],
    ["500 בחודש", 50_000],
  ])("reads %s", (text, agorot) => {
    expect(amountInQuestion(text)).toBe(agorot);
  });

  it("asks when several numbers have no clear currency", () => {
    expect(amountInQuestion("₪100 or ₪200?")).toBeNull();
  });
});

describe("another period", () => {
  const today = "2026-12-27";
  it.each([
    "what did I spend yesterday", "spending this week", "last week", "bills next week", "last month", "next month", "this year", "last year",
    "spending in May", "for march", "מה הוצאתי אתמול", "השבוע", "בשבוע שעבר", "בשבוע הבא", "בחודש שעבר", "בחודש הבא", "השנה",
    "שנה שעברה", "כמה הוצאתי בנובמבר", "صرفت امبارح", "هذا الأسبوع", "الأسبوع الماضي", "الأسبوع القادم", "الشهر الماضي",
    "الشهر الجاي", "previous month", "החודש הקודם", "בחודש הקודם", "الشهر الماضي", "spending in 2025", "כמה הוצאתי ב-2025", "في 2025", "هذه السنة", "السنة الماضية", "مصاريف تشرين الثاني",
  ])("notices %s", (text) => {
    expect(namesOtherPeriod(text, today)).toBe(true);
  });

  it.each(["May I save 1,000?", "spending in December", "this month", "היום", "החודש", "מה הוצאתי בדצמבר", "هذا الشهر", "كم تكلف في السنة", "spending in 2026"])(
    "stays quiet for %s",
    (text) => {
      expect(namesOtherPeriod(text, today)).toBe(false);
    },
  );
});
