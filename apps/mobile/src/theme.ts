import type { Category } from "./lib/types";

/**
 * Design tokens. Three themes, each in light and dark; Sage is the default (docs/design/motion-and-themes.md).
 * Screens never write a color themselves. test/theme.test.ts checks the contrast of every theme.
 */
export interface Palette {
  bg: string;
  surface: string;
  /** Inputs, tracks and quiet areas on a card. */
  surfaceLow: string;
  text: string;
  textMuted: string;
  /** Hints and placeholders. */
  textSubtle: string;
  /** Borders and icons only; too light for text. */
  outline: string;
  /** Main color: buttons, links and selected items. Readable as text on every surface. */
  accent: string;
  /** Softer main color for charts and decoration. Never for text. */
  accentMid: string;
  accentSoft: string;
  /** Text and icons on top of `accent`. */
  onPrimary: string;
  disabled: string;
  disabledText: string;
  /** Second, warm color for small decorations. Never for text. */
  pop: string;
  income: string;
  incomeSoft: string;
  warn: string;
  warnSoft: string;
  error: string;
  errorSoft: string;
  category: Record<Category, string>;
}

export type ThemeName = "sage" | "green" | "purple";
export type Mode = "light" | "dark";
export const THEME_NAMES: readonly ThemeName[] = ["sage", "green", "purple"];

const CATEGORY_LIGHT: Record<Category, string> = {
  groceries: "#41694F",
  transport: "#2E6F8E",
  eating_out: "#B4603C",
  health: "#A8475F",
  housing: "#7A5A1E",
  fun: "#6B55B5",
  other: "#6F7A74",
};
const CATEGORY_DARK: Record<Category, string> = {
  groceries: "#8FB79A",
  transport: "#7FB8D4",
  eating_out: "#E8A890",
  health: "#E39AAE",
  housing: "#D9B871",
  fun: "#B3A4F0",
  other: "#A3AFA9",
};

export const PALETTES: Record<ThemeName, Record<Mode, Palette>> = {
  sage: {
    light: {
      bg: "#F7F5F0",
      surface: "#FFFFFF",
      surfaceLow: "#F0EEE6",
      text: "#2B3330",
      textMuted: "#4F5A55",
      textSubtle: "#626C67",
      outline: "#7B8680",
      accent: "#41694F",
      accentMid: "#7FA58A",
      accentSoft: "#E3EEE5",
      onPrimary: "#FFFFFF",
      disabled: "#E4E2DA",
      disabledText: "#66706A",
      pop: "#F2B8A2",
      income: "#1F6B48",
      incomeSoft: "#D9F0E2",
      warn: "#7A4A08",
      warnSoft: "#FBE8CC",
      error: "#A8372F",
      errorSoft: "#FBE3DF",
      category: CATEGORY_LIGHT,
    },
    dark: {
      bg: "#1C2321",
      surface: "#242D2A",
      surfaceLow: "#2E3835",
      text: "#EEF1EC",
      textMuted: "#B9C4BE",
      textSubtle: "#A3AFA9",
      outline: "#7F8C86",
      accent: "#A3CBAE",
      accentMid: "#6E9A7B",
      accentSoft: "#2F4237",
      onPrimary: "#16211B",
      disabled: "#353F3B",
      disabledText: "#9AA59F",
      pop: "#E8A890",
      income: "#8FD3AC",
      incomeSoft: "#21402F",
      warn: "#F0C27B",
      warnSoft: "#43351C",
      error: "#F2A79E",
      errorSoft: "#4A2A28",
      category: CATEGORY_DARK,
    },
  },
  green: {
    light: {
      bg: "#F1F7F4",
      surface: "#FFFFFF",
      surfaceLow: "#E8F1EC",
      text: "#12241C",
      textMuted: "#43544C",
      textSubtle: "#566960",
      outline: "#74867D",
      accent: "#236B4C",
      accentMid: "#4FA47F",
      accentSoft: "#D6EDE1",
      onPrimary: "#FFFFFF",
      disabled: "#DCE6E1",
      disabledText: "#5E6F67",
      pop: "#B8D86B",
      income: "#1F6B48",
      incomeSoft: "#D9F0E2",
      warn: "#7A4A08",
      warnSoft: "#FBE8CC",
      error: "#A8372F",
      errorSoft: "#FBE3DF",
      category: CATEGORY_LIGHT,
    },
    dark: {
      bg: "#12201A",
      surface: "#1A2B23",
      surfaceLow: "#24382E",
      text: "#EAF4EE",
      textMuted: "#B4C8BD",
      textSubtle: "#9DB3A7",
      outline: "#789084",
      accent: "#7CCBA4",
      accentMid: "#3F8D69",
      accentSoft: "#214534",
      onPrimary: "#0D1C15",
      disabled: "#2A3B33",
      disabledText: "#93A89D",
      pop: "#C3DE80",
      income: "#8FD3AC",
      incomeSoft: "#21402F",
      warn: "#F0C27B",
      warnSoft: "#43351C",
      error: "#F2A79E",
      errorSoft: "#4A2A28",
      category: CATEGORY_DARK,
    },
  },
  purple: {
    light: {
      bg: "#F7F5FF",
      surface: "#FFFFFF",
      surfaceLow: "#F0ECFF",
      text: "#1F1A3D",
      textMuted: "#4B4568",
      textSubtle: "#625C80",
      outline: "#7F799A",
      accent: "#5443C9",
      accentMid: "#8E80F0",
      accentSoft: "#E7E2FF",
      onPrimary: "#FFFFFF",
      disabled: "#E3DFF2",
      disabledText: "#676183",
      pop: "#FFB4A2",
      income: "#1F6B48",
      incomeSoft: "#D9F0E2",
      warn: "#7A4A08",
      warnSoft: "#FBE8CC",
      error: "#A8372F",
      errorSoft: "#FBE3DF",
      category: CATEGORY_LIGHT,
    },
    dark: {
      bg: "#17142B",
      surface: "#211D3B",
      surfaceLow: "#2C274C",
      text: "#F1EEFF",
      textMuted: "#C0B9E0",
      textSubtle: "#ABA3CE",
      outline: "#867EAB",
      accent: "#B9ADFF",
      accentMid: "#7566E0",
      accentSoft: "#372F66",
      onPrimary: "#17142B",
      disabled: "#352F55",
      disabledText: "#A098C4",
      pop: "#FFB4A2",
      income: "#8FD3AC",
      incomeSoft: "#21402F",
      warn: "#F0C27B",
      warnSoft: "#43351C",
      error: "#F2A79E",
      errorSoft: "#4A2A28",
      category: CATEGORY_DARK,
    },
  },
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Smallest size of anything the user taps (44 points, Apple and WCAG). */
export const TOUCH_TARGET = 44;

export const radius = { sm: 12, md: 16, lg: 24, pill: 999 } as const;

/** Animation times in milliseconds. */
export const motion = { fast: 160, medium: 320, slow: 600, stagger: 60 } as const;
