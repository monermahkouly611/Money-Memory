/** The site may only say what is true. A new use of these words fails until someone adds the key here on purpose. */
import { describe, expect, it } from "vitest";
import { LANGS, TEXTS } from "../src/i18n.js";

const keysWith = (pattern: RegExp): string[] => [...new Set(LANGS.flatMap((lang) => Object.keys(TEXTS[lang]).filter((key) => pattern.test(TEXTS[lang][key] ?? ""))))];

describe("claims", () => {
  it("speaks of banks only to say there is no connection", () => {
    const allowed = ["footer.noBank", "meta.faq.desc", "home.not.bank", "home.not.bankText", "features.day.paste", "how.need.text", "about.rules.3Text", "faq.bank.q", "faq.bank.a"];
    expect(keysWith(/\bbank|בנק|بنك|بنوك/i).filter((key) => !allowed.includes(key))).toEqual([]);
  });

  it("speaks of artificial intelligence only where it says what is planned", () => {
    const allowed = ["features.ask.text", "features.next.ai", "pricing.row.ai", "faq.ai.q", "faq.ai.a"];
    expect(keysWith(/artificial intelligence|\bAI\b|בינה מלאכותית|ذكاء.{0,3}[اإ]صطناعي|الذكاء الاصطناعي|بالذكاء الاصطناعي/).filter((key) => !allowed.includes(key))).toEqual([]);
  });

  it("makes none of the forbidden promises", () => {
    const forbidden = [
      /automatic(ally)? import|\bsync|\bbest\b|number one|#1|trusted by|guarantee|\d[\d,.]*\+?\s*(users|people trust)/i,
      /ייבוא אוטומטי|סנכרון|מסתנכרן|הטוב ביותר|הכי טוב|מספר אחת|סומכים עלינו|מובטח|\d[\d,.]*\+?\s*משתמשים/,
      /استيراد تلقائي|مزامنة|الأفضل|رقم واحد|يثق بنا|مضمون|\d[\d,.]*\+?\s*مستخدم/,
    ];
    for (const pattern of forbidden) expect(keysWith(pattern)).toEqual([]);
  });
});
