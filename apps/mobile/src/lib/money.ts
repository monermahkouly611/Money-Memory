/** Money is always integer agorot (ILS cents). Never floats. */
const MAX_AGOROT = 2_000_000_000;

function plain(agorot: number): string {
  const abs = Math.abs(agorot);
  const whole = Math.floor(abs / 100);
  const cents = abs % 100;
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `₪${grouped}${cents === 0 ? "" : `.${String(cents).padStart(2, "0")}`}`;
}

/** Keeps an amount in one order (sign, ₪, number) also inside Hebrew and Arabic sentences. The marks are invisible. */
function isolate(text: string): string {
  return `\u2066${text}\u2069`;
}

export function formatAgorot(agorot: number): string {
  return isolate(`${agorot < 0 ? "-" : ""}${plain(agorot)}`);
}

/** "+₪250" or "-₪18". */
export function formatSigned(sign: "+" | "-", agorot: number): string {
  return isolate(`${sign}${plain(agorot)}`);
}

/** Whole shekels, for estimates where agorot would look more exact than they are. */
export function formatRounded(agorot: number): string {
  return formatAgorot(Math.round(agorot / 100) * 100);
}

/**
 * Arabic-Indic and Persian digits become 0-9, the Arabic decimal mark becomes a dot, and invisible direction
 * marks (which keyboards and copied messages add) are removed.
 */
export function normalizeDigits(text: string): string {
  return text
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/\u066B/g, ".")
    .replace(/[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "");
}

/**
 * "184.50" -> 18450, "1,200" -> 120000, "1,5" -> 150. Returns null for anything that is unclear or is not a
 * positive amount with at most 2 decimals.
 */
export function parseAmountToAgorot(text: string): number | null {
  const typed = normalizeDigits(text).trim();
  // U+066C is the Arabic thousands mark and U+060C the Arabic comma.
  const clean = typed.replace(/[\u066C\u060C]/g, ",");
  let plainNumber: string;
  if (/^[1-9]\d{0,2}(,\d{3})+(\.\d{1,2})?$/.test(clean)) plainNumber = clean.replace(/,/g, "");
  // The Arabic thousands mark never means a decimal point.
  else if (/^\d+([.,]\d{1,2})?$/.test(clean) && !typed.includes("\u066C")) plainNumber = clean.replace(",", ".");
  else return null;
  const [whole = "0", fraction = ""] = plainNumber.split(".");
  const agorot = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(agorot) || agorot <= 0 || agorot > MAX_AGOROT) return null;
  return agorot;
}

/** A number inside a sentence, with every mark that may belong to it. */
export const AMOUNT_TOKEN = "\\d[\\d.,\\u066C\\u060C]*";

/** Reads a token found with AMOUNT_TOKEN. Marks at the end belong to the sentence; an unclear token is refused whole. */
export function parseAmountToken(token: string): number | null {
  return parseAmountToAgorot(token.replace(/[.,\u066C\u060C]+$/, ""));
}

export function agorotToInputText(agorot: number): string {
  const whole = Math.floor(agorot / 100);
  const cents = agorot % 100;
  return cents === 0 ? String(whole) : `${whole}.${String(cents).padStart(2, "0")}`;
}
