/** Money is always integer agorot (ILS cents). Never floats. */
const MAX_AGOROT = 2_000_000_000;

export function formatAgorot(agorot: number): string {
  const negative = agorot < 0;
  const abs = Math.abs(agorot);
  const whole = Math.floor(abs / 100);
  const cents = abs % 100;
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const decimals = cents === 0 ? "" : `.${String(cents).padStart(2, "0")}`;
  return `${negative ? "-" : ""}₪${grouped}${decimals}`;
}

/** "184.50" -> 18450. Returns null for anything that is not a positive amount with at most 2 decimals. */
export function parseAmountToAgorot(text: string): number | null {
  const clean = text.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const [whole = "0", fraction = ""] = clean.split(".");
  const agorot = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(agorot) || agorot <= 0 || agorot > MAX_AGOROT) return null;
  return agorot;
}

export function agorotToInputText(agorot: number): string {
  const whole = Math.floor(agorot / 100);
  const cents = agorot % 100;
  return cents === 0 ? String(whole) : `${whole}.${String(cents).padStart(2, "0")}`;
}
