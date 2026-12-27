import { AMOUNT_TOKEN, normalizeDigits, parseAmountToken } from "./money";

/*
 * Understands a typed question, in English, Hebrew and Arabic. Rules only, on the phone: no AI and nothing is sent.
 */

export type Intent =
  | "spending"
  | "budget"
  | "due"
  | "owed"
  | "goals"
  | "subs"
  | "left"
  | "afford"
  | "today"
  | "iOwe"
  | "save"
  | "rising"
  | "saveAmount"
  | "nextWeek"
  | "subsYear"
  | "limits"
  | "howAddBill"
  | "howReminders"
  | "howLanguage"
  | "howExport"
  | "howPayEarly";

/** The questions offered first, under the chat. */
export const FIRST_QUESTIONS: readonly Intent[] = ["left", "saveAmount", "rising", "due", "limits", "spending"];
/** Shown after "More questions". */
export const MORE_QUESTIONS: readonly Intent[] = ["nextWeek", "subsYear", "save", "today", "iOwe", "budget", "owed", "goals", "subs"];
export const HOW_QUESTIONS: readonly Intent[] = ["howAddBill", "howReminders", "howLanguage", "howExport", "howPayEarly"];
export const SUGGESTED: readonly Intent[] = [...FIRST_QUESTIONS, ...MORE_QUESTIONS, ...HOW_QUESTIONS];

export type Classification =
  | { kind: "match"; intent: Intent }
  | { kind: "unsure"; nearest: Intent[] }
  | { kind: "unknown"; nearest: Intent[] };

/**
 * Lower case, 0-9 digits, no punctuation, and one spelling for Arabic letters that people write in several ways.
 * Numbers stay as separate words.
 */
export function cleanText(text: string): string {
  return (
    normalizeDigits(text.normalize("NFKC").toLowerCase())
      // Hebrew vowel points, Arabic marks and stretching.
      .replace(/[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
      .replace(/[\u0622\u0623\u0625]/g, "\u0627")
      .replace(/\u0649/g, "\u064A")
      .replace(/\u0629/g, "\u0647")
      .replace(/[^a-z0-9\u05D0-\u05EA\u0621-\u064A\u066E-\u06D3]+/g, " ")
      .replace(/(\d+)/g, " $1 ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function words(text: string): string[] {
  const clean = cleanText(text);
  return clean.length === 0 ? [] : clean.split(" ").map((w) => (/^\d+$/.test(w) ? "#" : w));
}

// Short words written attached to the start of a Hebrew or Arabic word.
const HEBREW_PREFIX = /^[\u05D4\u05D5\u05D1\u05DC\u05E9\u05DB\u05DE]{1,3}$/;
const ARABIC_PREFIX = /^(?:\u0627\u0644|[\u0648\u0628\u0644\u0641\u0643]){1,3}$/;

/** One word of a phrase against one word of the question. A trailing `*` allows any ending. */
function sameWord(word: string, pattern: string): boolean {
  if (pattern.endsWith("*")) return word.startsWith(pattern.slice(0, -1));
  if (word === pattern) return true;
  if (!word.endsWith(pattern)) return false;
  const prefix = word.slice(0, word.length - pattern.length);
  if (/^[\u05D0-\u05EA]/.test(pattern)) return HEBREW_PREFIX.test(prefix);
  if (/^[\u0621-\u064A]/.test(pattern)) return ARABIC_PREFIX.test(prefix);
  return false;
}

/** A phrase is a list of words next to each other; `a + b` needs both, anywhere. */
type Phrase = string[][];

function phrase(source: string): Phrase {
  return source.split("+").map((part) =>
    part
      .trim()
      .split(/\s+/)
      .map((w) => (w === "#" ? w : `${cleanText(w)}${w.endsWith("*") ? "*" : ""}`)),
  );
}

function has(tokens: readonly string[], wanted: Phrase): boolean {
  return wanted.every((part) => tokens.some((_, start) => part.every((p, i) => sameWord(tokens[start + i] ?? "", p))));
}

/** A rule counts once when any of its phrases is in the question. Phrases are separated by `|`. */
type Rule = readonly [weight: 1 | 2 | 3, phrases: string];

const RULES: Readonly<Record<Intent, readonly Rule[]>> = {
  spending: [
    [2, "spend|spent|spending|expens*|breakdown|category|categories"],
    [2, "money go|money went|where did"],
    [2, "הוצאה|הוצאות|הוצאתי|הוצאנו|פירוט|קטגוריה|קטגוריות"],
    [2, "أنفقت|صرفت|مصروف|مصروفي|مصروفات|مصروفاتي|مصاريف|مصاريفي|صرف|فئة|فئات"],
    [3, "לאן + כסף|اين ذهبت|وين راحت|وين + المصاري"],
    [1, "where|כסף|أموال|أموالي|وين"],
  ],
  today: [
    [2, "today|היום|اليوم"],
    [3, "spend + today|spent + today|הוצאתי + היום|הוצאות + היום|صرفت + اليوم|انفقت + اليوم|مصروف + اليوم"],
  ],
  left: [
    [3, "free to spend|left to spend|is left|have left|כמה נשאר|כמה נשארו|كم تبقى|كم بقي|كم باقي"],
    [2, "left|remain*|נשאר|נשארו|נותר|פנוי|باقي|بقي|تبقى|متبقي|ضل"],
  ],
  afford: [
    [3, "afford|can i buy|להרשות|לקנות|أشتري|أتحمل|شراء"],
    [2, "אפשר לי|بقدر"],
    // Two rules, so a named amount outweighs "spend ... today".
    [3, "can i spend #"],
    [3, "can i spend #"],
  ],
  save: [
    [3, "save more|how can i save|how do i save|cut down|cut back|לחסוך יותר|איך לחסוך|איך אפשר לחסוך|أوفر أكثر|كيف أوفر"],
    [2, "save|לחסוך|أوفر"],
  ],
  saveAmount: [
    [3, "can i save|can i put aside|put aside|set aside|אפשר לחסוך|לשים בצד|يمكنني توفير|بقدر أوفر|أقدر أوفر"],
    [3, "save #|לחסוך #|أوفر #|توفير #|أدخر #"],
  ],
  rising: [
    [3, "going up|gone up|went up|go up|increase*|rising|more expensive|price rise|הוצאות עלו|הוצאות שעלו"],
    [3, "התייקר|התייקרו|התייקרה|מתייקר|מתייקרים|עולות|עלייה|עליות|تزداد|تزيد|زادت|ارتفع|ارتفعت|أغلى|غليت|زيادة"],
    [2, "expenses + up|הוצאות עולות|زادت + مصاريفي|مصروفات + تزداد"],
  ],
  iOwe: [[3, "i owe|my debt*|אני חייב|אני חייבת|החובות שלי|חובות שלי|أنا مدين|ديوني|חובות יש לי|יש לי חובות|debt do i have|debts do i have|do i have debt*|علي ديون|عليا ديون"]],
  owed: [
    [3, "owe me|owes me|who owes|חייב לי|חייבים לי|מי חייב|مدين لي|يدين لي"],
    [2, "debt|debts|חובות|ديون"],
  ],
  goals: [
    [2, "goal|goals|saving|savings|saved|fund|חיסכון|יעד|יעדי|יעדים|חסכתי|هدف|أهداف|ادخار|توفير"],
    [3, "savings goal*|יעדי חיסכון|יעדי החיסכון|أهداف الادخار"],
  ],
  subs: [[2, "subscri*|netflix|spotify|מנוי|מנויים|מנויי|اشتراك|اشتراكات|اشتراكاتي"]],
  subsYear: [
    [
      3,
      "subscri* + year*|subscri* + annual*|מנויים + בשנה|מנוי + בשנה|מנויים + שנתית|מנויים + שנתי|اشتراكات + سنة|اشتراكات + سنويا|اشتراك + سنة|اشتراكاتي + سنة",
    ],
  ],
  budget: [[2, "budget|budgets|limit|limits|תקציב|מסגרת|מסגרות|ميزانية|ميزانيتي|حدود|الحد"]],
  limits: [
    [
      3,
      "suggest + budget|suggest + limit*|recommend* + budget|recommend* + limit*|limits suit|what budget|תציע + תקציב|הצע + תקציב|תציע + מסגרות|אילו מסגרות|اقترح + ميزانية|اقترح + حدود|تقترح + ميزانية",
    ],
    [3, "budget + suit*|limit* + suit*|מסגרות + מתאימות|תקציב + מתאים|حدود + المناسبة|ميزانية + مناسبة"],
  ],
  due: [
    [2, "bill|bills|payment|payments|חשבונות|תשלום|תשלומים|فاتورة|فواتير|دفعات"],
    [2, "due|overdue|late|upcoming|איחור|מועד|متأخر|مستحق|مستحقة"],
    [2, "pay|paying|לשלם|אשלם|أدفع|سأدفع"],
    [3, "next # days|הימים הקרובים|خلال # أيام"],
  ],
  nextWeek: [
    [2, "next week|שבוע הבא|اسبوع القادم|اسبوع الجاي|اسبوع المقبل"],
    [
      3,
      "next week + bill*|next week + payment*|שבוע הבא + חשבונות|שבוע הבא + תשלומים|שבוע הבא + לתשלום|اسبوع القادم + فواتير|اسبوع الجاي + فواتير|اسبوع القادم + دفعات",
    ],
    [2, "next week + pay|next week + due|שבוע הבא + לשלם|שבוע הבא + אשלם|اسبوع القادم + سأدفع|اسبوع القادم + أدفع|اسبوع الجاي + أدفع|اسبوع المقبل + أدفع"],
  ],
  howAddBill: [
    [3, "add a bill|add bill|add a payment|מוסיפים חשבון|מוסיפים תשלום|להוסיף תשלום|להוסיף חשבון|הוספת חשבון|أضيف فاتورة|إضافة فاتورة|اضيف دفعة"],
    [3, "how + add + bill|how + add + payment|איך + מוסיפים + חשבון|איך + להוסיף + חשבון|איך + מוסיפים + תשלום|איך + להוסיף + תשלום|كيف + أضيف + فاتورة"],
  ],
  howReminders: [
    [2, "reminder*|remind me|תזכורת|תזכורות|تذكير|تذكيرات|التذكيرات"],
    [3, "turn on + reminder*|מפעילים + תזכורות|להפעיל + תזכורות|أفعل + التذكيرات"],
  ],
  howLanguage: [
    [2, "language|שפה|لغة"],
    [3, "change + language|מחליפים שפה|להחליף שפה|أغير اللغة|تغيير اللغة"],
  ],
  howExport: [[3, "export*|ייצוא|מייצאים|מייצא|לייצא|أصدر|تصدير"]],
  howPayEarly: [
    [3, "pay + early|bill + early|payment + early|תשלום מוקדם|לשלם מוקדם|לשלם מראש|دفعا مبكرا|دفع مبكر|أدفع مبكرا|فاتورة مبكرا|أدفع + مبكرا"],
    [1, "early|מוקדם|مبكر|مبكرا"], [1, "pay + early|bill + early|payment + early|תשלום מוקדם|לשלם מוקדם|לשלם מראש|دفعا مبكرا|دفع مبكر|أدفع + مبكرا|فاتورة مبكرا"],
  ],
};

const COMPILED = (Object.entries(RULES) as [Intent, readonly Rule[]][]).map(([intent, rules]) => ({
  intent,
  rules: rules.map(([weight, list]) => ({ weight, phrases: list.split("|").map(phrase) })),
}));

/** The app has no how-to for deleting, so a question about it is never answered as something else. */
const DELETE_WORDS = "delete|remove|מוחקים|למחוק|מחיקה|مسح|أحذف|حذف".split("|").map(phrase);

export function classify(text: string): Classification {
  const tokens = words(text);
  const scored = COMPILED.map(({ intent, rules }) => ({
    intent,
    score: rules.reduce((sum, rule) => sum + (rule.phrases.some((p) => has(tokens, p)) ? rule.weight : 0), 0),
  }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  const [best, second] = scored;
  if (!best) return { kind: "unknown", nearest: ["left", "due", "spending"] };
  const deleting = DELETE_WORDS.some((p) => has(tokens, p));
  if (!deleting && best.score >= 2 && best.score > (second?.score ?? 0)) return { kind: "match", intent: best.intent };
  return { kind: "unsure", nearest: scored.slice(0, 3).map((x) => x.intent) };
}

/** The question type, or null when the app is not sure. */
export function detectIntent(text: string): Intent | null {
  const found = classify(text);
  return found.kind === "match" ? found.intent : null;
}

const CURRENCY_BEFORE = /(?:₪|\bnis|\bils)\s*$/i;
const CURRENCY_AFTER = /^\s*(?:₪|ש"ח|ש״ח|ש''ח|שח(?![\u05D0-\u05EA])|שקלים|שקל|شيكل|شيقل|nis\b|ils\b|shekels?\b)/i;

// A number followed by one of these is not an amount of money: "5k", "10%", "3 months".
const NOT_MONEY = [
  "%|\u066A",
  "k|thousands?|millions?|days?|weeks?|months?|years?",
  "אלף|אלפים|מיליון|מיליונים|אחוז|אחוזים|יום|ימים|שבוע|שבועות|חודש|חודשים|שנה|שנים",
  "ألف|الف|آلاف|مليون|ملايين|بالمئة|بالمية|يوم|أيام|ايام|أسبوع|اسبوع|أسابيع|شهر|أشهر|اشهر|شهور|سنة|سنه|سنوات|سنين",
];
const NOT_MONEY_AFTER = new RegExp(`^[\\s-]*(?:${NOT_MONEY[0]}|(?:${NOT_MONEY.slice(1).join("|")})(?![a-z\\u05D0-\\u05EA\\u0621-\\u064A]))`, "i");

/**
 * The amount written in a question, for example "can I afford 1,200?". Read from the original text. With several
 * numbers only the one next to a currency counts; otherwise null, so the person is asked.
 */
export function amountInQuestion(text: string): number | null {
  const clean = normalizeDigits(text);
  const found = [...clean.matchAll(new RegExp(AMOUNT_TOKEN, "g"))].filter(
    // A mark at the end of the token closes the sentence, so what comes next does not belong to the number.
    (m) => /[.,\u066C\u060C]$/.test(m[0]) || !NOT_MONEY_AFTER.test(clean.slice(m.index + m[0].length)),
  );
  const marked =
    found.length === 1
      ? found
      : found.filter((m) => {
          // Marks at the end of a token belong to the sentence.
          const token = m[0].replace(/[.,\u066C\u060C]+$/, "");
          return CURRENCY_BEFORE.test(clean.slice(0, m.index)) || CURRENCY_AFTER.test(clean.slice(m.index + token.length));
        });
  const [only, more] = marked;
  return only && !more ? parseAmountToken(only[0]) : null;
}

/** Names of each month. "may" is also a verb, so it counts only after a word that shows a month is meant. */
const MONTH_NAMES: readonly (readonly string[])[] = [
  ["january", "ינואר", "يناير", "كانون الثاني"],
  ["february", "פברואר", "فبراير", "شباط"],
  ["march", "מרץ", "מרס", "مارس", "آذار"],
  ["april", "אפריל", "أبريل", "نيسان"],
  ["in may", "for may", "of may", "during may", "since may", "last may", "next may", "this may", "מאי", "مايو", "أيار"],
  ["june", "יוני", "يونيو", "حزيران"],
  ["july", "יולי", "يوليو", "تموز"],
  ["august", "אוגוסט", "أغسطس", "شهر آب"],
  ["september", "ספטמבר", "سبتمبر", "أيلول"],
  ["october", "אוקטובר", "أكتوبر", "تشرين الأول"],
  ["november", "נובמבר", "نوفمبر", "تشرين الثاني"],
  ["december", "דצמבר", "ديسمبر", "كانون الأول"],
];

const OTHER_PERIODS = [
  "yesterday|אתמול|أمس|امبارح|البارحة",
  "this week|השבוע|هذا الاسبوع|هالاسبوع",
  "last week|שבוע שעבר|اسبوع الماضي|اسبوع الفائت",
  "next week|שבוע הבא|اسبوع القادم|اسبوع الجاي|اسبوع المقبل",
  "last month|previous month|חודש שעבר|חודש קודם|شهر الماضي|شهر الفائت",
  "next month|חודש הבא|شهر القادم|شهر الجاي|شهر المقبل",
  "this year|השנה|هذه السنة|هالسنة|هذا العام",
  "last year|שנה שעברה|سنة الماضية|عام الماضي",
]
  .join("|")
  .split("|")
  .map(phrase);

/** A year after a word that shows a year is meant, in the cleaned text. */
const NAMED_YEAR = /(?:^| )(?:in|ב|בשנת|في|عام|سنه) (20\d\d)(?= |$)/;

/** True when the question names a time other than the current month, which the app cannot calculate. */
export function namesOtherPeriod(text: string, today: string): boolean {
  const tokens = words(text);
  if (OTHER_PERIODS.some((p) => has(tokens, p))) return true;
  const year = NAMED_YEAR.exec(cleanText(text))?.[1];
  if (year !== undefined && Number(year) < Number(today.slice(0, 4))) return true;
  const current = Number(today.slice(5, 7)) - 1;
  return MONTH_NAMES.some((names, month) => month !== current && names.some((name) => has(tokens, phrase(name))));
}
