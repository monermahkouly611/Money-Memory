import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { DARK, LIGHT, type Colours } from "../src/tokens.js";

const themeFile = fileURLToPath(new URL("../../mobile/src/theme.ts", import.meta.url));

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Every pair of text and ground that the style sheet uses. */
const pairs = (c: Colours): Array<[string, string, string]> => [
  ["on deep", c.onDeep, c.deep],
  ["quiet on deep", c.quietOnDeep, c.deep],
  ["button on deep", "#2F5A41", "#F7F5F0"],
  ["text on bg", c.text, c.bg],
  ["text on surface", c.text, c.surface],
  ["text on surfaceLow", c.text, c.surfaceLow],
  ["text on accentSoft", c.text, c.accentSoft],
  ["muted on bg", c.textMuted, c.bg],
  ["muted on surface", c.textMuted, c.surface],
  ["muted on surfaceLow", c.textMuted, c.surfaceLow],
  ["link on bg", c.accent, c.bg],
  ["link on surface", c.accent, c.surface],
  ["link on surfaceLow", c.accent, c.surfaceLow],
  ["button", c.onAccent, c.accent],
  ["planned tag", c.warn, c.warnSoft],
  ["on peach", c.onPeach, c.peach],
  ["sheet ink", "#2B3330", c.sheet],
  ["sheet muted", "#4F5A55", c.sheet],
  ["sheet ink on peach cell", "#2B3330", "#F2B8A2"],
  ["sheet accent", "#41694F", c.sheet],
  ["note", "#2B3330", "#FFFFFF"],
  ["note muted", "#4F5A55", "#FFFFFF"],
];

describe("colours", () => {
  it("equals the app's Sage theme where they share a role", async () => {
    const theme = (await import(pathToFileURL(themeFile).href)) as { PALETTES: { sage: Record<"light" | "dark", Record<string, string>> } };
    expect(readFileSync(themeFile, "utf8")).toContain("sage");
    const shared = ["bg", "surface", "surfaceLow", "text", "textMuted", "accent", "accentSoft", "outline", "warn", "warnSoft"] as const;
    for (const [mode, colours] of [["light", LIGHT], ["dark", DARK]] as const) {
      const app = theme.PALETTES.sage[mode];
      for (const name of shared) expect(colours[name], `${mode} ${name}`).toBe(app[name]);
      expect(colours.peach).toBe(app.pop);
      expect(colours.onAccent).toBe(app.onPrimary);
    }
  });

  it("keeps every text pair at 4.5:1 or more in both modes", () => {
    for (const [mode, colours] of [["light", LIGHT], ["dark", DARK]] as const) {
      const weak = pairs(colours).filter(([, a, b]) => contrast(a, b) < 4.5).map(([name, a, b]) => `${mode} ${name} ${contrast(a, b).toFixed(2)}`);
      expect(weak).toEqual([]);
    }
  });
});
