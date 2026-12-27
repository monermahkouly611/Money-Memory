import type { Locale } from "@money-memory/shared";
import { Children, cloneElement, Fragment, isValidElement, useEffect, type ReactElement, type ReactNode } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { Appear, usePressScale } from "./motion";
import { LOCALES } from "../i18n";
import { useLocale } from "../i18n/LocaleProvider";
import { radius, spacing, TOUCH_TARGET } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";

const TOP_INSET = Platform.OS === "ios" ? 56 : (StatusBar.currentHeight ?? 24) + 8;

/** Layout helpers that follow the UI language (right-to-left for Hebrew and Arabic). */
export function useDir() {
  const { rtl } = useLocale();
  return {
    rtl,
    row: { flexDirection: rtl ? "row-reverse" : "row" } as ViewStyle,
    textAlign: { textAlign: rtl ? "right" : "left", writingDirection: rtl ? "rtl" : "ltr" } as TextStyle,
    alignStart: { alignItems: rtl ? "flex-end" : "flex-start" } as ViewStyle,
  };
}

/** Direct children as a flat list of elements with stable keys, looking inside fragments. */
function flatten(children: ReactNode): ReactElement[] {
  return Children.toArray(children).flatMap((child): ReactElement[] => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return child === "" ? [] : [<Text key={String(child)}>{child}</Text>];
    if (child.type !== Fragment) return [child];
    return flatten(child.props.children).map((inner) => cloneElement(inner, { key: `${child.key ?? ""}/${inner.key ?? ""}` }));
  });
}

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const styles = useStyles();
  // Cards build up from top to bottom when the screen opens. Fragments are opened, so each card moves on its own.
  const content = (
    <View style={styles.screenContent}>
      {flatten(children).map((child, order) => (
        <Appear key={child.key ?? order} order={order}>
          {child}
        </Appear>
      ))}
    </View>
  );
  return (
    <View style={styles.screen}>
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}>
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </View>
  );
}

type TextVariant = "hero" | "display" | "title" | "heading" | "body" | "label" | "caption";

export function AppText({
  variant = "body",
  color,
  style,
  children,
  numberOfLines,
  fit = false,
  onPress,
}: {
  variant?: TextVariant;
  color?: string;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
  /** For amounts: stays on one line and gets smaller instead of breaking in the middle of a number. */
  fit?: boolean;
  onPress?: () => void;
}) {
  const styles = useStyles();
  const dir = useDir();
  const isHeading = variant === "hero" || variant === "display" || variant === "title" || variant === "heading";
  return (
    <Text
      accessibilityRole={onPress ? "link" : isHeading ? "header" : undefined}
      numberOfLines={fit ? 1 : numberOfLines}
      adjustsFontSizeToFit={fit}
      minimumFontScale={0.6}
      onPress={onPress}
      style={[styles.text, textVariants[variant], dir.textAlign, color ? { color } : null, style]}
    >
      {children}
    </Text>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Round back arrow at the top, like a browser's. It points the way the language reads: right in Hebrew and Arabic. */
export function BackButton({ onPress }: { onPress: () => void }) {
  const colors = useColors();
  const { t, rtl } = useLocale();
  const dir = useDir();
  return (
    <View style={[dir.row, { justifyContent: "flex-start" }]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={t("common.back")}
        hitSlop={12}
        style={{
          width: TOUCH_TARGET,
          height: TOUCH_TARGET,
          borderRadius: TOUCH_TARGET / 2,
          backgroundColor: colors.surface,
          alignItems: "center",
          justifyContent: "center",
          shadowColor: "#000",
          shadowOpacity: 0.1,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 3,
        }}
      >
        <Text style={{ color: colors.accent, fontSize: 30, lineHeight: 34, fontWeight: "600" }}>
          {rtl ? "\u203A" : "\u2039"}
        </Text>
      </Pressable>
    </View>
  );
}

/** Shown while the first load runs. Screen readers announce it. */
export function LoadingState() {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  return (
    <Card>
      <View accessible accessibilityRole="progressbar" accessibilityLabel={t("state.loading")} style={styles.stateBody}>
        <ActivityIndicator color={colors.accent} />
        <AppText color={colors.textMuted}>{t("state.loading")}</AppText>
      </View>
    </Card>
  );
}

/** Shown when the data could not be loaded, with a way to try again. */
export function ErrorState({ onRetry }: { onRetry: () => void }) {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  return (
    <Card>
      <View accessibilityLiveRegion="polite" style={styles.stateBody}>
        <AppText color={colors.error}>{t("state.error")}</AppText>
      </View>
      <Button label={t("state.retry")} onPress={onRetry} variant="secondary" />
    </Card>
  );
}

/** Short confirmation (saved, deleted) near the bottom. Screen readers announce it when it appears. */
export function Notice({
  text,
  actionLabel,
  onAction,
  bottom,
}: {
  text: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Distance from the bottom of the screen, so it sits above the tab bar. */
  bottom: number;
}) {
  const styles = useStyles();
  const dir = useDir();
  // The live region below covers Android; iOS needs to be told.
  useEffect(() => {
    if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(text);
  }, [text]);
  return (
    <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={[dir.row, styles.notice, { bottom }]}>
      <Text style={[styles.noticeText, styles.noticeMessage, dir.textAlign]}>{text}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={actionLabel} hitSlop={8} style={styles.noticeAction}>
          <Text style={[styles.noticeText, styles.noticeActionText]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const dir = useDir();
  return <View style={[dir.row, { alignItems: "center" }, style]}>{children}</View>;
}

type ButtonVariant = "primary" | "secondary" | "quiet" | "accent" | "danger";

export function Button({
  label,
  onPress,
  disabled = false,
  variant = "primary",
  small = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: ButtonVariant;
  small?: boolean;
  /** When the visible label alone does not say what it acts on. */
  accessibilityLabel?: string;
}) {
  const colors = useColors();
  const styles = useStyles();
  const bg = disabled
    ? colors.disabled
    : variant === "primary"
      ? colors.accent
      : variant === "accent"
        ? colors.accent
        : variant === "danger"
          ? colors.errorSoft
          : variant === "quiet"
            ? "transparent"
          : colors.accentSoft;
  const fg = disabled
    ? colors.disabledText
    : variant === "secondary" || variant === "quiet"
      ? colors.accent
      : variant === "danger"
        ? colors.error
        : colors.onPrimary;
  const press = usePressScale();
  return (
    <Pressable
      {...press.handlers}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
    >
      <Animated.View style={[styles.button, small ? styles.buttonSmall : null, { backgroundColor: bg }, press.style]}>
        <Text style={[styles.buttonLabel, small ? styles.buttonLabelSmall : null, { color: fg }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

export function Field({
  label,
  hint,
  error,
  ...input
}: { label: string; hint?: string; error?: string | null } & TextInputProps) {
  const colors = useColors();
  const styles = useStyles();
  const dir = useDir();
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        placeholderTextColor={colors.textSubtle}
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        {...input}
        style={[styles.input, dir.textAlign, error ? styles.inputError : null]}
      />
      {error ? (
        // Announced when it appears, so a screen reader user hears the error without moving focus.
        <View accessibilityLiveRegion="polite">
          <AppText variant="caption" color={colors.error}>
            {error}
          </AppText>
        </View>
      ) : hint ? (
        <AppText variant="caption" color={colors.textSubtle}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected ? styles.chipSelected : null]}
    >
      <Text style={[styles.chipLabel, selected ? styles.chipLabelSelected : null]}>{label}</Text>
    </Pressable>
  );
}

/**
 * A wrapping row of chips. With `columns` every chip gets the same width and the rows fill the card,
 * on any screen size, so the buttons never sit in a ragged row.
 */
export function ChipRow({ children, columns }: { children: ReactNode; columns?: number }) {
  const styles = useStyles();
  const dir = useDir();
  if (!columns) return <View style={[dir.row, styles.chipRow]}>{children}</View>;
  const width = `${100 / columns}%` as const;
  return (
    <View style={[dir.row, { flexWrap: "wrap", marginHorizontal: -spacing.xs }]}>
      {Children.toArray(children).map((child, index) => (
        <View key={index} style={{ width, padding: spacing.xs }}>
          {child}
        </View>
      ))}
    </View>
  );
}

export function Checkbox({
  checked,
  onToggle,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const styles = useStyles();
  const dir = useDir();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onToggle}
      style={[dir.row, styles.checkboxRow]}
    >
      <View style={[styles.checkbox, checked ? styles.checkboxChecked : null]}>
        {checked ? <Text style={styles.checkmark}>{"✓"}</Text> : null}
      </View>
      <View style={styles.checkboxBody}>{children}</View>
    </Pressable>
  );
}

export function LanguageSwitcher() {
  const styles = useStyles();
  const { locale, setLocale, t } = useLocale();
  const dir = useDir();
  return (
    <View style={[dir.row, styles.langRow]}>
      {LOCALES.map((code: Locale) => (
        <Chip key={code} label={t(`lang.${code}`)} selected={code === locale} onPress={() => setLocale(code)} />
      ))}
    </View>
  );
}

const textVariants = StyleSheet.create({
  // Same-width digits, so a number does not jump when it changes.
  hero: { fontSize: 40, fontWeight: "800", fontVariant: ["tabular-nums"] },
  display: { fontSize: 30, fontWeight: "700" },
  title: { fontSize: 24, fontWeight: "700" },
  heading: { fontSize: 18, fontWeight: "700" },
  body: { fontSize: 15 },
  label: { fontSize: 13, fontWeight: "600" },
  caption: { fontSize: 12 },
});

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.bg, paddingTop: TOP_INSET },
  scrollContent: { paddingBottom: 120 },
  screenContent: { padding: spacing.lg, gap: spacing.lg },
  text: { color: colors.text },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 1,
  },
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  buttonSmall: { minHeight: TOUCH_TARGET, borderRadius: radius.sm, paddingHorizontal: spacing.md },
  buttonLabel: { fontSize: 16, fontWeight: "700", textAlign: "center" },
  buttonLabelSmall: { fontSize: 14 },
  field: { gap: spacing.sm },
  input: {
    minHeight: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceLow,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    color: colors.text,
  },
  inputError: { borderWidth: 1, borderColor: colors.error },
  chip: {
    minHeight: TOUCH_TARGET,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceLow,
    alignItems: "center",
    justifyContent: "center",
  },
  chipSelected: { backgroundColor: colors.accentSoft },
  chipLabel: { fontSize: 14, fontWeight: "600", color: colors.textMuted },
  chipLabelSelected: { color: colors.accent },
  chipRow: { flexWrap: "wrap", gap: spacing.sm },
  checkboxRow: { alignItems: "center", gap: spacing.md },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.surface,
    // A 2-point outline keeps the empty box visible (at least 3:1 against the card).
    borderWidth: 2,
    borderColor: colors.outline,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkmark: { color: colors.onPrimary, fontSize: 18, fontWeight: "700" },
  checkboxBody: { flex: 1 },
  stateBody: { gap: spacing.md, alignItems: "center" },
  notice: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    justifyContent: "space-between",
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    alignItems: "center",
    gap: spacing.md,
    elevation: 8,
  },
  noticeText: { color: colors.onPrimary, fontSize: 15, fontWeight: "700" },
  noticeMessage: { flexShrink: 1 },
  noticeAction: { flexShrink: 0, minHeight: TOUCH_TARGET, minWidth: TOUCH_TARGET, alignItems: "center", justifyContent: "center" },
  noticeActionText: { textDecorationLine: "underline" },
  langRow: { gap: spacing.sm, justifyContent: "center" },
}));
