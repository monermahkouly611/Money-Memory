// Design tokens taken from the Stitch pack (green set for auth and forms, purple accent for Home).
export const colors = {
  bg: "#F7F9FF",
  surface: "#FFFFFF",
  surfaceLow: "#F1F4F9",
  surfaceHigh: "#E5E8EE",
  text: "#181C20",
  textMuted: "#3F4945",
  outline: "#6F7975", // borders and icons only; too light for text
  textSubtle: "#5A6560", // hints and placeholders, 4.5:1 or better on every surface
  outlineVariant: "#BEC9C4",
  primary: "#005645",
  primaryContainer: "#1F6F5C",
  onPrimary: "#FFFFFF",
  chipActive: "#DAE5E1",
  error: "#BA1A1A",
  errorSoft: "#FDECEA",
  accent: "#5035D0",
  accentSoft: "#EFEAFE",
  income: "#0B7A52",
  disabled: "#E0E3E8",
  disabledText: "#8A9490",
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
/** Smallest size of anything the user taps (44 points, Apple and WCAG). */
export const TOUCH_TARGET = 44;
export const radius = { sm: 10, md: 16, lg: 22, pill: 999 } as const;
