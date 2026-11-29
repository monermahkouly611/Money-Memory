import type { Locale } from "@money-memory/shared";
import { Children, type ReactNode } from "react";
import {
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
import { LOCALES } from "../i18n";
import { useLocale } from "../i18n/LocaleProvider";
import { colors, radius, spacing } from "../theme";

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

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const content = <View style={styles.screenContent}>{children}</View>;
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

type TextVariant = "display" | "title" | "heading" | "body" | "label" | "caption";

export function AppText({
  variant = "body",
  color,
  style,
  children,
  numberOfLines,
  onPress,
}: {
  variant?: TextVariant;
  color?: string;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
  onPress?: () => void;
}) {
  const dir = useDir();
  return (
    <Text
      numberOfLines={numberOfLines}
      onPress={onPress}
      style={[styles.text, textVariants[variant], dir.textAlign, color ? { color } : null, style]}
    >
      {children}
    </Text>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Round back arrow at the top, like a browser's. It points the way the language reads: right in Hebrew and Arabic. */
export function BackButton({ onPress }: { onPress: () => void }) {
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
          width: 44,
          height: 44,
          borderRadius: 22,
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
        <Text style={{ color: colors.primary, fontSize: 30, lineHeight: 34, fontWeight: "600" }}>
          {rtl ? "\u203A" : "\u2039"}
        </Text>
      </Pressable>
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const dir = useDir();
  return <View style={[dir.row, { alignItems: "center" }, style]}>{children}</View>;
}

type ButtonVariant = "primary" | "secondary" | "accent" | "danger";

export function Button({
  label,
  onPress,
  disabled = false,
  variant = "primary",
  small = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: ButtonVariant;
  small?: boolean;
}) {
  const bg = disabled
    ? colors.disabled
    : variant === "primary"
      ? colors.primary
      : variant === "accent"
        ? colors.accent
        : variant === "danger"
          ? colors.errorSoft
          : colors.chipActive;
  const fg = disabled
    ? colors.disabledText
    : variant === "secondary"
      ? colors.primary
      : variant === "danger"
        ? colors.error
        : colors.onPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        small ? styles.buttonSmall : null,
        { backgroundColor: bg, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <Text style={[styles.buttonLabel, small ? styles.buttonLabelSmall : null, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  hint,
  error,
  ...input
}: { label: string; hint?: string; error?: string | null } & TextInputProps) {
  const dir = useDir();
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        placeholderTextColor={colors.outline}
        {...input}
        style={[styles.input, dir.textAlign, error ? styles.inputError : null]}
      />
      {error ? (
        <AppText variant="caption" color={colors.error}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color={colors.outline}>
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
  display: { fontSize: 30, fontWeight: "700" },
  title: { fontSize: 24, fontWeight: "700" },
  heading: { fontSize: 18, fontWeight: "700" },
  body: { fontSize: 15 },
  label: { fontSize: 13, fontWeight: "600" },
  caption: { fontSize: 12 },
});

const styles = StyleSheet.create({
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
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  buttonSmall: { minHeight: 40, borderRadius: radius.sm, paddingHorizontal: spacing.md },
  buttonLabel: { fontSize: 16, fontWeight: "700" },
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
    minHeight: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceLow,
    alignItems: "center",
    justifyContent: "center",
  },
  chipSelected: { backgroundColor: colors.chipActive },
  chipLabel: { fontSize: 14, fontWeight: "600", color: colors.textMuted },
  chipLabelSelected: { color: colors.primary },
  chipRow: { flexWrap: "wrap", gap: spacing.sm },
  checkboxRow: { alignItems: "center", gap: spacing.md },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.surfaceHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: { backgroundColor: colors.primary },
  checkmark: { color: colors.onPrimary, fontSize: 18, fontWeight: "700" },
  checkboxBody: { flex: 1 },
  langRow: { gap: spacing.sm, justifyContent: "center" },
});
