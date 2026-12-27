import { useRef, useState } from "react";
import { Alert, Animated, Pressable, StyleSheet, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { diffDays, formatDate } from "../lib/dates";
import { formatAgorot, formatSigned } from "../lib/money";
import type { PayState } from "../lib/pay";
import { installmentPercent, paidSoFarAgorot, remainingAgorot } from "../lib/summary";
import type { Obligation } from "../lib/types";
import { radius, spacing } from "../theme";
import { makeStyles, useColors, useTheme } from "../state/ThemeProvider";
import { Icon } from "./Icon";
import { IconCircle, NameAmount, ProgressBar, Tag, kindGlyph } from "./kit";
import { AppText, Button, Card, Row, useDir } from "./primitives";

const PAID_SHOWN_MS = 700;

/** One open bill, subscription or debt, with its main action. */
export function DueCard({
  item,
  today,
  payStatus,
  onDone,
  onOpen,
  onRemind,
  onSnooze,
}: {
  item: Obligation;
  today: string;
  /** From `payState` with the full list: whether this item asks for payment now. */
  payStatus: PayState;
  /** Resolves to false when the server refused, so the card comes back. */
  onDone: (item: Obligation) => Promise<boolean>;
  onOpen: (item: Obligation) => void;
  /** Only for money owed to me: opens the share sheet with a friendly message. */
  onRemind?: (item: Obligation) => void;
  /** Moves the reminder to tomorrow. Only for bills and subscriptions. */
  onSnooze?: (item: Obligation) => void;
}) {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  const { reduceMotion } = useTheme();
  const dir = useDir();
  const paid = useRef(new Animated.Value(0)).current;
  const [paying, setPaying] = useState(false);
  /** State updates too late to stop two quick taps or two alerts; the ref does not. */
  const sent = useRef(false);

  /** The card turns green, the stamp lands, and only then does the item leave the list. */
  async function pay() {
    if (sent.current) return;
    sent.current = true;
    setPaying(true);
    if (!reduceMotion) {
      await new Promise<void>((resolve) => {
        Animated.spring(paid, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 12 }).start();
        setTimeout(resolve, PAID_SHOWN_MS);
      });
    }
    if (await onDone(item)) return;
    sent.current = false;
    paid.setValue(0);
    setPaying(false);
  }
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
  const early = payStatus.state !== "due";
  const paidText =
    payStatus.state === "paid"
      ? t(receivable ? "home.receivedOn" : "home.paidOn", { date: formatDate(payStatus.paidOn) })
      : null;
  const nextText = paidText ? t("home.nextPayment", { date: formatDate(item.dueDate) }) : null;
  const markLabel = receivable ? t("home.markReceived") : t("home.markPaid");
  const earlyLabel = receivable ? t("home.receiveEarly") : t("home.payEarly");

  /** Paying ahead by accident is easy to do, so it needs a second, deliberate press. */
  function confirmEarly() {
    Alert.alert(
      t(receivable ? "pay.earlyReceivedTitle" : "pay.earlyTitle", { name: item.name }),
      t(receivable ? "pay.earlyReceivedText" : "pay.earlyText", {
        amount: formatAgorot(item.amountAgorot),
        date: formatDate(item.dueDate),
      }),
      [
        { text: t("common.cancel"), style: "cancel" },
        { text: markLabel, onPress: () => void pay() },
      ],
    );
  }

  return (
    <Card>
      <Pressable
        onPress={() => onOpen(item)}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${paidText ? `${paidText}, ${nextText}` : status}, ${amount}`}
      >
        <Row style={styles.top}>
          <IconCircle glyph={kindGlyph(item.kind)} tone={days < 0 ? "red" : receivable ? "green" : "accent"} />
          <NameAmount
            style={styles.nameAmount}
            name={
              <>
                <AppText variant="heading">{item.name}</AppText>
                <Row style={styles.tags}>
                  {paidText ? (
                    <Tag label={paidText} tone="green" />
                  ) : (
                    <Tag label={receivable && days >= 0 ? t("debts.owesYou") : status} tone={days < 0 ? "red" : receivable ? "green" : "accent"} />
                  )}
                  <AppText variant="caption" color={colors.textMuted}>
                    {t(`kind.${item.kind}`)}
                  </AppText>
                </Row>
                {nextText ? (
                  <AppText variant="caption" color={colors.textMuted}>
                    {nextText}
                  </AppText>
                ) : null}
              </>
            }
            amount={
              <AppText variant="heading" color={receivable ? colors.income : days < 0 ? colors.error : colors.text}>
                {amount}
              </AppText>
            }
          />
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
        {early ? (
          // A column that aligns to the reading start keeps the button at its natural width.
          <View style={[styles.early, dir.alignStart]}>
            <Button
              small
              variant="secondary"
              label={earlyLabel}
              accessibilityLabel={`${earlyLabel}, ${item.name}`}
              disabled={paying}
              onPress={confirmEarly}
            />
          </View>
        ) : (
          <View style={styles.grow}>
            <Button
              small
              variant={receivable ? "primary" : "accent"}
              label={markLabel}
              accessibilityLabel={`${markLabel}, ${item.name}`}
              disabled={paying}
              onPress={() => void pay()}
            />
          </View>
        )}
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
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.wash, { opacity: paid.interpolate({ inputRange: [0, 1], outputRange: [0, 0.94], extrapolate: "clamp" }) }]}
      >
        <Animated.View
          style={[
            styles.stamp,
            { transform: [{ rotate: "-8deg" }, { scale: paid.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) }] },
          ]}
        >
          <Icon name="check" color={colors.income} size={26} />
          <AppText variant="title" color={colors.income}>
            {t(receivable ? "stamp.received" : "stamp.paid")}
          </AppText>
        </Animated.View>
      </Animated.View>
    </Card>
  );
}

const useStyles = makeStyles((colors) => ({
  top: { alignItems: "center", gap: spacing.md },
  grow: { flex: 1, gap: spacing.xs },
  nameAmount: { flex: 1 },
  tags: { flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  plan: { gap: spacing.sm },
  between: { justifyContent: "space-between", gap: spacing.md },
  actions: { gap: spacing.sm },
  second: { flexShrink: 0 },
  early: { flexShrink: 1 },
  wash: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.lg,
    backgroundColor: colors.incomeSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  stamp: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 3,
    borderColor: colors.income,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
}));
