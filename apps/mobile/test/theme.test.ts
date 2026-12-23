import { describe, expect, it } from "vitest";
import { PALETTES, THEME_NAMES, type Palette } from "../src/theme";

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/** Text on background pairs the screens use. All need 4.5:1 (IS 5568, WCAG AA). */
function textPairs(c: Palette): [string, string, string][] {
  const on = (names: (keyof Palette)[], backs: (keyof Palette)[]) =>
    names.flatMap((n) => backs.map((b): [string, string, string] => [`${n} on ${b}`, String(c[n]), String(c[b])]));
  return [
    ...on(["text", "textMuted"], ["bg", "surface", "surfaceLow", "accentSoft"]),
    ...on(["textSubtle"], ["bg", "surface", "surfaceLow"]),
    ...on(["accent"], ["bg", "surface", "surfaceLow", "accentSoft"]),
    ...on(["income"], ["surface", "incomeSoft"]),
    ...on(["error"], ["bg", "surface", "errorSoft", "accentSoft"]),
    ...on(["warn"], ["warnSoft"]),
    ...on(["onPrimary"], ["accent"]),
  ];
}

describe.each(THEME_NAMES.flatMap((name) => (["light", "dark"] as const).map((mode) => [name, mode] as const)))("%s %s", (name, mode) => {
  const c = PALETTES[name][mode];
  it("text is readable", () => {
    const weak = textPairs(c).filter(([, a, b]) => contrast(a, b) < 4.5).map(([label, a, b]) => `${label} ${contrast(a, b).toFixed(2)}`);
    expect(weak).toEqual([]);
  });
  it("icons, outlines and chart colors stand out", () => {
    const weak = [["outline", c.outline], ...Object.entries(c.category)].filter(([, v]) => contrast(v ?? "", c.surface) < 3).map(([k]) => k);
    expect(weak).toEqual([]);
  });
});
