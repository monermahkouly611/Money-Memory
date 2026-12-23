import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AccessibilityInfo, StatusBar, StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";
import { readSetting, writeSetting } from "../lib/storage";
import { PALETTES, THEME_NAMES, type Mode, type Palette, type ThemeName } from "../theme";

export type ModeChoice = "system" | Mode;
export const MODE_CHOICES: readonly ModeChoice[] = ["system", "light", "dark"];

interface ThemeState {
  colors: Palette;
  name: ThemeName;
  mode: ModeChoice;
  choose: (change: { name?: ThemeName; mode?: ModeChoice }) => void;
  /** The phone asks apps not to animate. Every animation must then show its end state at once. */
  reduceMotion: boolean;
}

const ThemeContext = createContext<ThemeState | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [name, setName] = useState<ThemeName>("sage");
  const [mode, setMode] = useState<ModeChoice>("system");
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let alive = true;
    void readSetting("mm.theme").then((saved) => {
      if (!alive || !saved) return;
      const [savedName, savedMode] = saved.split(":");
      setName(THEME_NAMES.find((n) => n === savedName) ?? "sage");
      setMode(MODE_CHOICES.find((m) => m === savedMode) ?? "system");
    });
    AccessibilityInfo.isReduceMotionEnabled()
      .then((on) => alive && setReduceMotion(on))
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);

  const choose = useCallback(
    (change: { name?: ThemeName; mode?: ModeChoice }) => {
      const nextName = change.name ?? name;
      const nextMode = change.mode ?? mode;
      setName(nextName);
      setMode(nextMode);
      void writeSetting("mm.theme", `${nextName}:${nextMode}`);
    },
    [name, mode],
  );

  const shown: Mode = mode === "system" ? (system === "dark" ? "dark" : "light") : mode;
  const colors = PALETTES[name][shown];
  const value = useMemo<ThemeState>(() => ({ colors, name, mode, choose, reduceMotion }), [colors, name, mode, choose, reduceMotion]);
  return (
    <ThemeContext.Provider value={value}>
      <StatusBar barStyle={shown === "dark" ? "light-content" : "dark-content"} />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeState {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider");
  return value;
}

export function useColors(): Palette {
  return useTheme().colors;
}

type NamedStyles<T> = { [K in keyof T]: ViewStyle | TextStyle | ImageStyle };

/** Styles that depend on the theme. Each palette's styles are built once and reused. */
export function makeStyles<T extends NamedStyles<T>>(build: (colors: Palette) => T & NamedStyles<T>): () => T {
  const built = new Map<Palette, T>();
  return function useStyles() {
    const colors = useColors();
    const ready = built.get(colors);
    if (ready) return ready;
    const styles = StyleSheet.create(build(colors)) as T;
    built.set(colors, styles);
    return styles;
  };
}
