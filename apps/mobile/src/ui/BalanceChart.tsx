import { Animated, StyleSheet, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { formatDate } from "../lib/dates";
import type { ForecastPoint } from "../lib/forecast";
import { formatAgorot } from "../lib/money";
import { radius, spacing } from "../theme";
import { useColors } from "../state/ThemeProvider";
import { useGrow } from "./motion";
import { AppText, Row, useDir } from "./primitives";

/** Expected money left, one bar per day until the end of the month. Days with a payment due are marked with a dot. */
export function BalanceChart({ points, height = 96 }: { points: readonly ForecastPoint[]; height?: number }) {
  const colors = useColors();
  const { t } = useLocale();
  const dir = useDir();
  const grown = useGrow(1);
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return null;
  const top = Math.max(1, ...points.map((p) => Math.abs(p.leftAgorot)));
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t("forecast.chartLabel", {
        start: formatAgorot(first.leftAgorot),
        end: formatAgorot(last.leftAgorot),
        date: formatDate(last.date),
      })}
      style={styles.wrap}
    >
      <View style={[dir.row, styles.bars, { height }]}>
        {points.map((p) => (
          <View key={p.date} style={styles.slot}>
            <Animated.View
              style={[
                styles.bar,
                {
                  height: grown.interpolate({ inputRange: [0, 1], outputRange: [3, Math.max(3, (Math.abs(p.leftAgorot) / top) * (height - 12))] }),
                  backgroundColor: p.leftAgorot < 0 ? colors.error : p.due.length > 0 ? colors.accent : colors.accentMid,
                  opacity: p.due.length > 0 || p.leftAgorot < 0 ? 1 : 0.45,
                },
              ]}
            />
            <View style={[styles.mark, p.due.length > 0 ? { backgroundColor: colors.accent } : null]} />
          </View>
        ))}
      </View>
      <Row style={styles.ends}>
        <AppText variant="caption" color={colors.textMuted}>
          {t("home.dueToday")}
        </AppText>
        <AppText variant="caption" color={colors.textMuted}>
          {formatDate(last.date)}
        </AppText>
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  bars: { alignItems: "flex-end", gap: 3 },
  slot: { flex: 1, alignItems: "stretch", justifyContent: "flex-end", gap: 4 },
  bar: { borderRadius: radius.sm / 2 },
  mark: { width: 5, height: 5, borderRadius: 3, alignSelf: "center" },
  ends: { justifyContent: "space-between" },
});
