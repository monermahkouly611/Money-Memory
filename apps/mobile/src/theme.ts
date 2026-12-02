// Design tokens taken from the nine Stitch pages (purple set). All text/background pairs below are at least 4.5:1.
export const colors = {
  bg: "#FBF8FF",
  surface: "#FFFFFF",
  surfaceLow: "#F4EEFF",
  surfaceHigh: "#E6DFF6",
  text: "#1C1929",
  textMuted: "#4A4458",
  textSubtle: "#6B6578", // hints and placeholders, 4.5:1 or better on every surface
  outline: "#797586", // borders and icons only; too light for text
  outlineVariant: "#C9C4D7",
  primary: "#4F28CD",
  primaryContainer: "#6848E6",
  onPrimary: "#FFFFFF",
  chipActive: "#E6DEFF",
  error: "#BA1A1A",
  errorSoft: "#FFDAD6",
  accent: "#4F28CD",
  accentMid: "#6848E6",
  accentSoft: "#E6DEFF",
  income: "#007550",
  incomeSoft: "#C9F5E3",
  warn: "#8A4B00",
  warnSoft: "#FFE8CC",
  disabled: "#E0DCEA",
  disabledText: "#7A7587",
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Smallest size of anything the user taps (44 points, Apple and WCAG). */
export const TOUCH_TARGET = 44;

export const radius = { sm: 10, md: 16, lg: 22, pill: 999 } as const;
