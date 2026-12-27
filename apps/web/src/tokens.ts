/** The colours of the website. The ones shared with the app equal its Sage theme (test/tokens.test.ts checks it). */
export interface Colours {
  /** Header, hero, closing band and footer. */
  deep: string;
  onDeep: string;
  quietOnDeep: string;
  bg: string;
  surface: string;
  surfaceLow: string;
  text: string;
  textMuted: string;
  accent: string;
  onAccent: string;
  accentSoft: string;
  outline: string;
  warn: string;
  warnSoft: string;
  /** Calendar top, Pro column top, markers. Never text on a light ground. */
  peach: string;
  onPeach: string;
  /** The calendar page stays cream in both modes. */
  sheet: string;
}

export const LIGHT: Colours = {
  deep: "#2F5A41",
  onDeep: "#F7F5F0",
  quietOnDeep: "#D5E4D9",
  bg: "#F7F5F0",
  surface: "#FFFFFF",
  surfaceLow: "#F0EEE6",
  text: "#2B3330",
  textMuted: "#4F5A55",
  accent: "#41694F",
  onAccent: "#FFFFFF",
  accentSoft: "#E3EEE5",
  outline: "#7B8680",
  warn: "#7A4A08",
  warnSoft: "#FBE8CC",
  peach: "#F2B8A2",
  onPeach: "#2B3330",
  sheet: "#F7F5F0",
};

export const DARK: Colours = {
  deep: "#22392D",
  onDeep: "#EEF1EC",
  quietOnDeep: "#B9C4BE",
  bg: "#1C2321",
  surface: "#242D2A",
  surfaceLow: "#2E3835",
  text: "#EEF1EC",
  textMuted: "#B9C4BE",
  accent: "#A3CBAE",
  onAccent: "#16211B",
  accentSoft: "#2F4237",
  outline: "#7F8C86",
  warn: "#F0C27B",
  warnSoft: "#43351C",
  peach: "#E8A890",
  onPeach: "#1C2321",
  sheet: "#EEF1EC",
};

const kebab = (name: string): string => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const variables = (colours: Colours): string =>
  Object.entries(colours)
    .map(([name, value]) => `--${kebab(name)}:${String(value)}`)
    .join(";");

export function colourCss(): string {
  return `:root{${variables(LIGHT)}}\n@media (prefers-color-scheme: dark){:root{${variables(DARK)}}}\n`;
}
