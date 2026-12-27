import { parseISODate, toISODate, todayISO } from "./dates";
import { AMOUNT_TOKEN, normalizeDigits, parseAmountToken } from "./money";
import type { Category } from "./types";

export interface ParsedSms {
  type: "expense" | "income";
  amountAgorot: number;
  merchant: string;
  date: string;
  category: Category;
}

// Currency signs and words. Only ₪, NIS and ILS may also stand before their number.
const CURRENCY = /₪|NIS|ILS|ש"ח|ש״ח|שח|שקלים|שקל|شيكل|شيقل|shekels?/gi;
const SIGN_FIRST = /^(?:₪|NIS|ILS)$/i;
// Numbers are taken whole, so an unclear one can never be shortened into a smaller amount.
const NUMBER_BEFORE_SIGN = new RegExp(`(?:^|[^\\d/.,\\u066C\\u060C])(${AMOUNT_TOKEN})\\s*$`);
/** The hour and colon in front of minutes, as in "14:30". */
const HOUR_AND_COLON = /(?:^|\D)\d{1,2}:$/;
const NUMBER_AFTER_SIGN = new RegExp(`^\\s*(${AMOUNT_TOKEN})(\\/?)`);
const DOTTED_DATE = /^(\d{1,2})\.(\d{1,2})(\.(\d{2}|\d{4}))?\.?$/;
/** "27.12.26", but not "27.12". */
const HAS_YEAR = /^\d{1,2}\.\d{1,2}\.\d{2}/;
/** A whole number of 4 digits or more, without any mark: it can be the last digits of a card. */
const BARE_DIGITS = /^\d{4,}$/;

/** Ends with agorot: "45.90" or "45,9". */
const HAS_DECIMALS = /[.,]\d{1,2}[.,]?$/;

/** The number directly before the sign. The minutes of a time of day are not one. */
function numberBefore(text: string): string | undefined {
  const token = NUMBER_BEFORE_SIGN.exec(text)?.[1];
  if (token === undefined) return undefined;
  const head = text.trimEnd().slice(0, -token.length);
  return HOUR_AND_COLON.test(head) ? undefined : token;
}

/** "27.12" or "27.12.2026". */
function looksLikeDate(token: string): boolean {
  const found = DOTTED_DATE.exec(token);
  if (!found) return false;
  const day = Number(found[1]);
  const month = Number(found[2]);
  return day >= 1 && day <= 31 && month >= 1 && month <= 12;
}

const MERCHANT_PATTERNS: readonly RegExp[] = [
  /(?:בבית עסק|בית עסק|אצל)\s*[:\-]?\s*([^.,\n]+?)(?=\s+(?:בתאריך|ב-?\d|ב־?\d|on\s)|[.,\n]|$)/i,
  /\bat\s+([^.,\n]+?)(?=\s+on\s|\s+\d{1,2}[/.]\d{1,2}|[.,\n]|$)/i,
  /(?:عند|لدى)\s+([^.,\n]+?)(?=\s+(?:بتاريخ|في\s)|[.,\n]|$)/,
];

const INCOME_WORDS = /(הופקד|זיכוי|משכורת|deposit|credited|received|salary|إيداع|تم إيداع)/i;

const CATEGORY_WORDS: ReadonlyArray<readonly [Category, RegExp]> = [
  ["groceries", /(שופרסל|רמי לוי|מגה|ויקטורי|יוחננוף|סופר\b|שוק|supermarket|grocer|market|بقالة|سوبرماركت)/i],
  ["transport", /(פז\b|סונול|דלק|דור אלון|רב[- ]?קו|גט\b|gett|uber|מוניות|חניה|fuel|gas station|parking|وقود|بنزين)/i],
  ["eating_out", /(קפה|קופי|מסעדה|פיצה|וולט|wolt|מקדונלד|בורגר|cafe|coffee|restaurant|pizza|burger|مطعم|قهوة)/i],
  ["health", /(סופר[- ]?פארם|בית מרקחת|מכבי|כללית|מאוחדת|לאומית|רופא|pharm|clinic|doctor|صيدلية|عيادة)/i],
  ["housing", /(שכירות|ארנונה|ועד בית|חשמל|מים\b|גז\b|rent|electric|water bill|إيجار|كهرباء)/i],
  ["fun", /(נטפליקס|netflix|spotify|קולנוע|סינמה|cinema|yes planet|משחק|game|سينما)/i],
];

function guessCategory(text: string): Category {
  for (const [category, pattern] of CATEGORY_WORDS) {
    if (pattern.test(text)) return category;
  }
  return "other";
}

function dateFromText(text: string, today: string): string {
  const match = /(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})/.exec(text);
  if (!match) return today;
  const d = Number(match[1]);
  const m = Number(match[2]);
  const rawYear = Number(match[3]);
  const y = match[3] && match[3].length === 2 ? 2000 + rawYear : rawYear;
  const iso = toISODate({ y, m, d });
  return parseISODate(iso) ? iso : today;
}

/**
 * The amount beside the first currency sign that has a number next to it. A number directly before the sign comes
 * first, so a date after the sign ("45.90 ₪ 27.12") is not read as money. If that amount is unclear the answer is
 * null, never another amount further on.
 */
function amountInMessage(text: string): number | null {
  for (const sign of text.matchAll(CURRENCY)) {
    const before = numberBefore(text.slice(0, sign.index));
    const found = SIGN_FIRST.test(sign[0]) ? NUMBER_AFTER_SIGN.exec(text.slice(sign.index + sign[0].length)) : null;
    // A number with a slash after it starts a date.
    const after = found && found[2] === "" ? found[1] : undefined;
    const touchesBefore = before !== undefined && !/\s/.test(text.charAt(sign.index - 1));
    const touchesAfter = after !== undefined && !/\s/.test(text.charAt(sign.index + sign[0].length));
    if (after !== undefined && !looksLikeDate(after)) {
      // "Cafe 65 ₪45.90": the sign belongs to the number it touches.
      if (touchesAfter && !touchesBefore) return parseAmountToken(after);
      // "Cafe 65 NIS 45.90": a whole number on one side and agorot on the other is unclear.
      if (before !== undefined && touchesBefore === touchesAfter && !HAS_DECIMALS.test(before) && HAS_DECIMALS.test(after)) {
        return null;
      }
    }
    // "Cafe 65 ₪12.10": the sign touches what may be a date, so the whole number before it is not the amount either.
    if (after !== undefined && looksLikeDate(after) && touchesAfter && !touchesBefore) {
      if (before !== undefined && !HAS_DECIMALS.test(before) && !looksLikeDate(before)) return null;
    }
    // Card digits or a date before the sign: "card 1234 ₪45.90", "27.12 ₪45.90".
    if (before !== undefined && after !== undefined && (looksLikeDate(before) || BARE_DIGITS.test(before))) {
      // A date with a year after the sign is clearly a date, so the number before it is the amount.
      if (looksLikeDate(after)) {
        if (HAS_YEAR.test(after)) return parseAmountToken(before);
        return null;
      }
      // Otherwise only the number that the sign touches. Both or neither is unclear.
      if (touchesBefore === touchesAfter) return null;
      return parseAmountToken(touchesBefore ? before : after);
    }
    const token = before ?? after;
    if (token !== undefined) return parseAmountToken(token);
  }
  return null;
}

/**
 * Reads a bank text message: amount, merchant, date and a category guess. Runs on the phone only.
 * Returns null when no amount can be found.
 */
export function parseSms(text: string, today: string = todayISO()): ParsedSms | null {
  const clean = normalizeDigits(text).replace(/\s+/g, " ").trim();
  if (clean.length === 0) return null;
  const amountAgorot = amountInMessage(clean);
  if (amountAgorot === null) return null;

  let merchant = "";
  for (const pattern of MERCHANT_PATTERNS) {
    const found = pattern.exec(clean)?.[1];
    if (found) {
      merchant = found.trim().slice(0, 60);
      break;
    }
  }
  return {
    type: INCOME_WORDS.test(clean) ? "income" : "expense",
    amountAgorot,
    merchant,
    date: dateFromText(clean, today),
    category: guessCategory(`${merchant} ${clean}`),
  };
}
