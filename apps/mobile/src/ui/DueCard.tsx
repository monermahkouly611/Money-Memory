import { Pressable, StyleSheet, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { diffDays, formatDate } from "../lib/dates";
import { formatAgorot, formatSigned } from "../lib/money";
import { installmentPercent, paidSoFarAgorot, remainingAgorot } from "../lib/summary";
import type { Obligation } from "../lib/types";
import { colors, spacing } from "../theme";
import { IconCircle, ProgressBar, Tag, kindGlyph } from "./kit";
import { AppText, Button, Card, Row } from "./primitives";

/** One open bill, subscription or debt, with its main action. */
export function DueCard({
  item,
  today,
  onDone,
  onOpen,
  onRemind,
  onSnooze,
}: {
  item: Obligation;
  today: string;
  onDone: (item: Obligation) => void;
  onOpen: (item: Obligation) => void;
  /** Only for money owed to me: opens the share sheet with a friendly message. */
  onRemind?: (item: Obligation) => void;
  /** Moves the reminder to tomorrow. Only for bills and subscriptions. */
  onSnooze?: (item: Obligation) => void;
}) {
  const { t } = useLocale();
  const days = diffDays(item.dueDate, today);
  const receivable = item.kind === "owed_to_me";
  const status =
    days < 0
      ? t("home.daysLate", { n: -days })
      : days === 0
        ? t("home.dueToday")
        : days === 1
          ? t("home.dueTomorrow")
          : days <= 7
            ? t("home.dueInDays", { n: days })
            : t("home.dueOn", { date: formatDate(item.dueDate) });
  const amount = receivable ? formatSigned("+", item.amountAgorot) : formatAgorot(item.amountAgorot);
  const hasPlan = item.installmentTotal !== null && item.installmentNumber !== null;
  return (
    <Card>
      <Pressable
        onPress={() => onOpen(item)}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${status}, ${amount}`}
      >
        <Row style={styles.top}>
          <IconCircle glyph={kindGlyph(item.kind)} tone={days < 0 ? "red" : receivable ? "green" : "purple"} />
          <View style={styles.grow}>
            <AppText variant="heading">{item.name}</AppText>
            <Row style={styles.tags}>
              <Tag label={receivable && days >= 0 ? t("debts.owesYou") : status} tone={days < 0 ? "red" : receivable ? "green" : "purple"} />
              <AppText variant="caption" color={colors.textMuted}>
                {t(`kind.${item.kind}`)}
              </AppText>
            </Row>
          </View>
          <AppText variant="heading" color={receivable ? colors.income : days < 0 ? colors.error : colors.text}>
            {amount}
          </AppText>
        </Row>
      </Pressable>
      {hasPlan ? (
        <View style={styles.plan}>
          <Row style={styles.between}>
            <AppText variant="caption" color={colors.textMuted}>
              {t("debts.installment", { n: item.installmentNumber ?? 0, total: item.installmentTotal ?? 0 })}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {t("debts.paidSoFar", { amount: formatAgorot(paidSoFarAgorot(item)) })}
            </AppText>
          </Row>
          <ProgressBar percent={installmentPercent(item)} label={t("debts.installmentProgress")} />
          <AppText variant="caption" color={colors.textMuted}>
            {t("debts.remaining", { amount: formatAgorot(remainingAgorot(item)) })}
          </AppText>
        </View>
      ) : null}
      <Row style={styles.actions}>
        <View style={styles.grow}>
          <Button
            small
            variant={receivable ? "primary" : "accent"}
            label={receivable ? t("home.markReceived") : t("home.markPaid")}
            onPress={() => onDone(item)}
          />
        </View>
        {onRemind ? (
          <View style={styles.second}>
            <Button small variant="secondary" label={t("home.remind")} onPress={() => onRemind(item)} />
          </View>
        ) : null}
        {onSnooze ? (
          <View style={styles.second}>
            <Button small variant="secondary" label={t("home.snooze")} onPress={() => onSnooze(item)} />
          </View>
        ) : null}
      </Row>
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: "center", gap: spacing.md },
  grow: { flex: 1, gap: spacing.xs },
  tags: { alignItems: "center", gap: spacing.sm },
  plan: { gap: spacing.sm },
  between: { justifyContent: "space-between", gap: spacing.md },
  actions: { gap: spacing.sm },
  second: { flexShrink: 0 },
});
