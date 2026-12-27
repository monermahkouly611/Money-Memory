import type { ReactNode } from "react";
import { Animated, Pressable, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import type { Category, EntryKind } from "../lib/types";
import { radius, spacing, TOUCH_TARGET, type Palette } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";
import { Icon, type IconName } from "./Icon";
import { useGrow } from "./motion";
import { AppText, BackButton, Card, Row, useDir } from "./primitives";

export type Tone = "neutral" | "accent" | "green" | "red" | "amber";

function toneOf(colors: Palette, tone: Tone): { bg: string; fg: string } {
  switch (tone) {
    case "neutral":
      return { bg: colors.surfaceLow, fg: colors.textMuted };
    case "accent":
      return { bg: colors.accentSoft, fg: colors.accent };
    case "green":
      return { bg: colors.incomeSoft, fg: colors.income };
    case "red":
      return { bg: colors.errorSoft, fg: colors.error };
    case "amber":
      return { bg: colors.warnSoft, fg: colors.warn };
  }
}

/** Small picture for a category or entry type. Decorative: the text next to it carries the meaning. */
const CATEGORY_GLYPH: Record<Category, IconName> = {
  groceries: "cart",
  transport: "bus",
  eating_out: "fork",
  health: "heart",
  housing: "home",
  fun: "star",
  other: "box",
};
const KIND_GLYPH: Record<EntryKind, IconName> = {
  bill: "receipt",
  expense: "bag",
  income: "coins",
  i_owe: "card",
  owed_to_me: "people",
  subscription: "repeat",
};

export function categoryGlyph(category: Category): IconName {
  return CATEGORY_GLYPH[category];
}

export function kindGlyph(kind: EntryKind): IconName {
  return KIND_GLYPH[kind];
}

export function IconCircle({ glyph, tone = "accent" }: { glyph: IconName; tone?: Tone }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.iconCircle, { backgroundColor: toneOf(colors, tone).bg }]}
    >
      <Icon name={glyph} color={toneOf(colors, tone).fg} />
    </View>
  );
}

/** Round person button in the top corner. Opens Account. */
export function AvatarButton({ onPress }: { onPress: () => void }) {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t("account.title")}
      hitSlop={6}
      style={styles.avatar}
    >
      <Icon name="user" color={colors.onPrimary} />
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
  const colors = useColors();
  const styles = useStyles();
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
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={[styles.tag, { backgroundColor: toneOf(colors, tone).bg }]}>
      <Text style={[styles.tagText, { color: toneOf(colors, tone).fg }]}>{label}</Text>
    </View>
  );
}

/** Horizontal bar. `percent` can pass 100 (the bar stops at full and turns red when `over`). */
export function ProgressBar({
  percent,
  tone = "accent",
  label,
}: {
  percent: number;
  tone?: Tone;
  label: string;
}) {
  const colors = useColors();
  const styles = useStyles();
  const shown = Math.max(0, Math.min(100, percent));
  const grown = useGrow(shown);
  const width = grown.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] });
  const fill = tone === "green" ? colors.income : tone === "red" ? colors.error : tone === "amber" ? colors.warn : colors.accent;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(shown) }}
      style={styles.track}
    >
      <Animated.View style={[styles.fill, { width, backgroundColor: fill }]} />
    </View>
  );
}

/**
 * A name with its amount at the end of the line. When there is no room for both, the amount moves under the name,
 * so neither is broken in the middle of a word or a number.
 */
export function NameAmount({ name, amount, style }: { name: ReactNode; amount: ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  const dir = useDir();
  const { fontScale } = useWindowDimensions();
  return (
    <View style={[dir.row, styles.nameAmount, style]}>
      <View style={[styles.nameBlock, { flexBasis: 140 * fontScale }]}>{name}</View>
      <View style={styles.amountBlock}>{amount}</View>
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
  glyph?: IconName;
}) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Card style={styles.stat}>
      <Row style={styles.statTop}>
        <AppText variant="label" color={colors.textMuted} style={styles.grow}>
          {label}
        </AppText>
        {glyph ? <IconCircle glyph={glyph} /> : null}
      </Row>
      <AppText variant="title" color={valueColor ?? colors.text} fit>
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
  countTone = "neutral",
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  count?: number;
  /** Red only when the count needs action. */
  countTone?: Tone;
}) {
  const colors = useColors();
  const styles = useStyles();
  const dir = useDir();
  return (
    <Row style={styles.sectionRow}>
      <View style={[dir.row, styles.grow, styles.sectionTitle]}>
        <AppText variant="heading">{title}</AppText>
        {count !== undefined && count > 0 ? <Tag label={String(count)} tone={countTone} /> : null}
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
  const colors = useColors();
  const styles = useStyles();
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
  const colors = useColors();
  return (
    <Card>
      <AppText color={colors.textMuted}>{text}</AppText>
      {children}
    </Card>
  );
}

const useStyles = makeStyles((colors) => ({
  iconCircle: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  avatar: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    borderRadius: TOUCH_TARGET / 2,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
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
  nameAmount: { flexWrap: "wrap", alignItems: "center", columnGap: spacing.md, rowGap: spacing.xs },
  nameBlock: { flexGrow: 1, flexShrink: 1, gap: spacing.xs },
  amountBlock: { flexShrink: 0, maxWidth: "100%" },
  sectionRow: { alignItems: "center", justifyContent: "space-between", gap: spacing.md, marginTop: spacing.sm },
  sectionTitle: { alignItems: "center", gap: spacing.sm },
  link: { minHeight: TOUCH_TARGET, justifyContent: "center", paddingHorizontal: spacing.sm },
  segment: { backgroundColor: colors.surfaceLow, borderRadius: radius.pill, padding: 4 },
  segmentItem: { flex: 1, minHeight: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.sm },
  segmentSelected: { backgroundColor: colors.surface },
  segmentText: { fontSize: 13, fontWeight: "700", textAlign: "center" },
}));
