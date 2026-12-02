import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import type { Category, EntryKind } from "../lib/types";
import { colors, radius, spacing, TOUCH_TARGET } from "../theme";
import { AppText, BackButton, Card, Row, useDir } from "./primitives";

export type Tone = "neutral" | "purple" | "green" | "red" | "amber";

const TONES: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: colors.surfaceLow, fg: colors.textMuted },
  purple: { bg: colors.accentSoft, fg: colors.accent },
  green: { bg: colors.incomeSoft, fg: colors.income },
  red: { bg: colors.errorSoft, fg: colors.error },
  amber: { bg: colors.warnSoft, fg: colors.warn },
};

/** Small picture for a category or entry type. Decorative: the text next to it carries the meaning. */
const CATEGORY_GLYPH: Record<Category, string> = {
  groceries: "🛒",
  transport: "🚌",
  eating_out: "🍴",
  health: "💊",
  housing: "🏠",
  fun: "🎮",
  other: "🧩",
};
const KIND_GLYPH: Record<EntryKind, string> = {
  bill: "🧾",
  expense: "🛍️",
  income: "💵",
  i_owe: "💳",
  owed_to_me: "🤝",
  subscription: "🔁",
};

/** Colour of a category in charts and bars. The text next to it always says the category name. */
export const CATEGORY_COLORS: Record<Category, string> = {
  groceries: "#4F28CD",
  transport: "#0A7EA4",
  eating_out: "#007550",
  health: "#BA1A1A",
  housing: "#8A4B00",
  fun: "#B4469A",
  other: "#797586",
};

export function categoryGlyph(category: Category): string {
  return CATEGORY_GLYPH[category];
}

export function kindGlyph(kind: EntryKind): string {
  return KIND_GLYPH[kind];
}

export function IconCircle({ glyph, tone = "purple" }: { glyph: string; tone?: Tone }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.iconCircle, { backgroundColor: TONES[tone].bg }]}
    >
      <Text style={styles.iconGlyph}>{glyph}</Text>
    </View>
  );
}

/** Round person button in the top corner. Opens Account. */
export function AvatarButton({ onPress }: { onPress: () => void }) {
  const { t } = useLocale();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t("account.title")}
      hitSlop={6}
      style={styles.avatar}
    >
      <View style={styles.avatarHead} />
      <View style={styles.avatarBody} />
    </Pressable>
  );
}

/** Screen header: back arrow (inner screens) or just the title (main tabs), and the Account button. */
export function Header({
  title,
  subtitle,
  onBack,
  onAccount,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  onAccount?: () => void;
}) {
  const dir = useDir();
  return (
    <View style={styles.headerWrap}>
      {onBack ? <BackButton onPress={onBack} /> : null}
      <View style={[dir.row, styles.headerRow]}>
        <View style={styles.headerText}>
          <AppText variant="display">{title}</AppText>
          {subtitle ? (
            <AppText color={colors.textMuted} style={styles.headerSubtitle}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {onAccount ? <AvatarButton onPress={onAccount} /> : null}
      </View>
    </View>
  );
}

export function Tag({ label, tone = "neutral" }: { label: string; tone?: Tone }) {
  return (
    <View style={[styles.tag, { backgroundColor: TONES[tone].bg }]}>
      <Text style={[styles.tagText, { color: TONES[tone].fg }]}>{label}</Text>
    </View>
  );
}

/** Horizontal bar. `percent` can pass 100 (the bar stops at full and turns red when `over`). */
export function ProgressBar({
  percent,
  tone = "purple",
  label,
}: {
  percent: number;
  tone?: Tone;
  label: string;
}) {
  const shown = Math.max(0, Math.min(100, percent));
  const fill = tone === "green" ? colors.income : tone === "red" ? colors.error : tone === "amber" ? colors.warn : colors.accent;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(shown) }}
      style={styles.track}
    >
      <View style={[styles.fill, { width: `${shown}%`, backgroundColor: fill }]} />
    </View>
  );
}

export function StatCard({
  label,
  value,
  caption,
  valueColor,
  glyph,
}: {
  label: string;
  value: string;
  caption?: string;
  valueColor?: string;
  glyph?: string;
}) {
  return (
    <Card style={styles.stat}>
      <Row style={styles.statTop}>
        <AppText variant="label" color={colors.textMuted} style={styles.grow}>
          {label}
        </AppText>
        {glyph ? <IconCircle glyph={glyph} /> : null}
      </Row>
      <AppText variant="title" color={valueColor ?? colors.text}>
        {value}
      </AppText>
      {caption ? (
        <AppText variant="caption" color={colors.textMuted}>
          {caption}
        </AppText>
      ) : null}
    </Card>
  );
}

export function SectionTitle({
  title,
  action,
  onAction,
  count,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  count?: number;
}) {
  const dir = useDir();
  return (
    <Row style={styles.sectionRow}>
      <View style={[dir.row, styles.grow, styles.sectionTitle]}>
        <AppText variant="heading">{title}</AppText>
        {count !== undefined && count > 0 ? <Tag label={String(count)} tone="red" /> : null}
      </View>
      {action && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={action} style={styles.link}>
          <AppText variant="label" color={colors.accent}>
            {action}
          </AppText>
        </Pressable>
      ) : null}
    </Row>
  );
}

export function SegmentedTabs<K extends string>({
  items,
  value,
  onChange,
}: {
  items: readonly { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
}) {
  const dir = useDir();
  return (
    <View style={[dir.row, styles.segment]}>
      {items.map((item) => {
        const selected = item.key === value;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={[styles.segmentItem, selected ? styles.segmentSelected : null]}
          >
            <Text style={[styles.segmentText, { color: selected ? colors.accent : colors.textMuted }]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function EmptyCard({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <Card>
      <AppText color={colors.textMuted}>{text}</AppText>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  iconCircle: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  iconGlyph: { fontSize: 18 },
  avatar: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    borderRadius: TOUCH_TARGET / 2,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarHead: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.onPrimary },
  avatarBody: { width: 18, height: 9, borderTopLeftRadius: 9, borderTopRightRadius: 9, backgroundColor: colors.onPrimary, marginTop: 2 },
  headerWrap: { gap: spacing.md },
  headerRow: { alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  headerText: { flex: 1, gap: spacing.xs },
  headerSubtitle: { fontSize: 14 },
  tag: { alignSelf: "flex-start", paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.pill },
  tagText: { fontSize: 12, fontWeight: "700" },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceLow, overflow: "hidden" },
  fill: { height: 8, borderRadius: radius.pill },
  stat: { flex: 1, gap: spacing.sm },
  statTop: { gap: spacing.sm, alignItems: "center" },
  grow: { flex: 1 },
  sectionRow: { alignItems: "center", justifyContent: "space-between", gap: spacing.md, marginTop: spacing.sm },
  sectionTitle: { alignItems: "center", gap: spacing.sm },
  link: { minHeight: TOUCH_TARGET, justifyContent: "center", paddingHorizontal: spacing.sm },
  segment: { backgroundColor: colors.surfaceLow, borderRadius: radius.pill, padding: 4 },
  segmentItem: { flex: 1, minHeight: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.sm },
  segmentSelected: { backgroundColor: colors.surface },
  segmentText: { fontSize: 13, fontWeight: "700", textAlign: "center" },
});
