import { Pressable, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { formatDate, monthKey, todayISO } from "../lib/dates";
import { forecastMonth } from "../lib/forecast";
import { findInsights } from "../lib/insights";
import { formatAgorot, formatSigned } from "../lib/money";
import { payState } from "../lib/pay";
import { cashFlow, goalPercent, isOpen, neededPerMonthAgorot, needsAttention, observe, summarizeMonth } from "../lib/summary";
import type { Category, Obligation } from "../lib/types";
import { useNav } from "../nav/NavProvider";
import { useEntries } from "../state/EntriesProvider";
import { useReminders } from "../state/RemindersProvider";
import { useDismissed } from "../state/useDismissed";
import { usePlan } from "../state/PlanProvider";
import { radius, spacing } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";
import { DueCard } from "../ui/DueCard";
import { InsightCards } from "../ui/InsightCards";
import { LeftToSpendCard } from "../ui/LeftToSpendCard";
import {
  EmptyCard,
  Header,
  IconCircle,
  NameAmount,
  ProgressBar,
  SectionTitle,
  StatCard,
  categoryGlyph,
} from "../ui/kit";
import { AppText, Button, Card, ErrorState, LoadingState, Row, Screen } from "../ui/primitives";
import { useMarkDone } from "../ui/useMarkDone";
import { useRemind } from "../ui/useRemind";

const MAX_DUE_SHOWN = 3;
/** A few at a time: a wall of advice gets ignored. */
const MAX_INSIGHTS = 2;
const REMINDER_OFFER = "reminder-offer";

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.legendItem}>
      <Row style={styles.legendHead}>
        <View style={[styles.dot, styles.legendDot, { backgroundColor: color }]} />
        <AppText variant="caption" color={colors.textMuted} style={styles.legendLabel}>
          {label}
        </AppText>
      </Row>
      <AppText variant="label" fit>
        {value}
      </AppText>
    </View>
  );
}

export function HomeScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  const nav = useNav();
  const remind = useRemind();
  const markDone = useMarkDone();
  const { obligations, transactions, loading, loadError, retry } = useEntries();
  const { goals, moveMoney } = usePlan();
  const today = todayISO();
  const month = summarizeMonth(transactions, obligations, today);
  const flow = cashFlow(month, obligations, today);
  const forecast = forecastMonth(transactions, obligations, today);
  const { isDismissed, dismiss } = useDismissed();
  const reminders = useReminders();
  // Offered once there is something to be reminded about, never as the first thing a new person sees.
  const offerReminders =
    reminders.ready &&
    !reminders.prefs.enabled &&
    reminders.permission !== "denied" &&
    obligations.some(isOpen) &&
    !isDismissed(REMINDER_OFFER);
  const insights = findInsights(transactions, obligations, today)
    .filter((x) => !isDismissed(x.id))
    .slice(0, MAX_INSIGHTS);
  const attention = needsAttention(obligations, today);
  const recent = [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const goal = goals[0];
  const remark = observe(transactions, obligations, today);
  const monthNumber = Number(monthKey(today).split("-")[1]);
  const year = today.slice(0, 4);

  const spentOfIncome =
    month.incomeAgorot > 0 ? t("home.percentOfIncome", { n: Math.round((month.spentAgorot / month.incomeAgorot) * 100) }) : undefined;
  const barTotal = Math.max(month.incomeAgorot, month.spentAgorot + flow.reservedAgorot, 1);
  const free = Math.max(0, flow.freeAgorot);

  const openEntry = (item: Obligation) => nav.push({ name: "form", editing: { source: "obligation", id: item.id } });

  return (
    <Screen>
      <Header
        title={t("home.thisMonth")}
        subtitle={`${t(`month.${monthNumber}`)} ${year}`}
        onAccount={() => nav.push({ name: "account" })}
      />

      {loading ? <LoadingState /> : null}
      {!loading && loadError ? <ErrorState onRetry={retry} /> : null}
      {loading || loadError ? null : (
        <>
          <LeftToSpendCard forecast={forecast} />
          {offerReminders ? (
            <Card>
              <AppText variant="heading">{t("reminder.offerTitle")}</AppText>
              <AppText color={colors.textMuted}>{t("reminder.offerText")}</AppText>
              <Row style={styles.statRow}>
                <View style={styles.grow}>
                  <Button small label={t("reminder.turnOn")} onPress={() => void reminders.update({ enabled: true })} />
                </View>
                <View style={styles.grow}>
                  <Button small variant="quiet" label={t("reminder.notNow")} onPress={() => dismiss(REMINDER_OFFER)} />
                </View>
              </Row>
            </Card>
          ) : null}
          {insights.length > 0 ? <InsightCards insights={insights} onDismiss={dismiss} /> : null}

          <SectionTitle
            title={t("home.needsYou")}
            count={attention.length}
            countTone="red"
            action={attention.length > 0 ? t("home.seeAll") : undefined}
            onAction={() => nav.push({ name: "billsDebts" })}
          />
          {attention.length === 0 ? (
            <EmptyCard text={t("home.nothingDue")} />
          ) : (
            attention.slice(0, MAX_DUE_SHOWN).map((item) => (
              <DueCard
                key={item.id}
                item={item}
                today={today}
                payStatus={payState(item, obligations, today)}
                onDone={markDone}
                onOpen={openEntry}
                onRemind={item.kind === "owed_to_me" ? remind : undefined}
              />
            ))
          )}

          <Row style={styles.statRow}>
            <StatCard label={t("home.income")} value={formatAgorot(month.incomeAgorot)} valueColor={colors.income} glyph="down" />
            <StatCard
              label={t("home.spent")}
              value={formatAgorot(month.spentAgorot)}
              caption={spentOfIncome}
              valueColor={colors.accent}
              glyph="up"
            />
          </Row>

          <Card>
            <AppText variant="heading">{t("home.monthSplit")}</AppText>
            <View
              accessible
              accessibilityRole="image"
              accessibilityLabel={`${t("home.spent")} ${formatAgorot(month.spentAgorot)}, ${t("home.reserved")} ${formatAgorot(flow.reservedAgorot)}, ${t("home.free")} ${formatAgorot(flow.freeAgorot)}`}
              style={styles.flowBar}
            >
              <View style={{ flex: month.spentAgorot / barTotal, backgroundColor: colors.accentMid }} />
              <View style={{ flex: flow.reservedAgorot / barTotal, backgroundColor: colors.pop }} />
              <View style={{ flex: free / barTotal, backgroundColor: colors.income }} />
              <View style={{ flex: Math.max(0, 1 - (month.spentAgorot + flow.reservedAgorot + free) / barTotal), backgroundColor: colors.surfaceLow }} />
            </View>
            <Row style={styles.legendRow}>
              <Legend color={colors.accentMid} label={t("home.spent")} value={formatAgorot(month.spentAgorot)} />
              <Legend color={colors.pop} label={t("home.reserved")} value={formatAgorot(flow.reservedAgorot)} />
              <Legend color={colors.income} label={t("home.free")} value={formatAgorot(flow.freeAgorot)} />
            </Row>
          </Card>

          <Row style={styles.statRow}>
            <Pressable
              style={styles.grow}
              onPress={() => nav.push({ name: "billsDebts" })}
              accessibilityRole="button"
              accessibilityLabel={t("home.billsDebts")}
            >
              <Card style={styles.shortcut}>
                <IconCircle glyph="receipt" />
                <AppText variant="heading" style={styles.shortcutTitle}>
                  {t("home.billsDebts")}
                </AppText>
              </Card>
            </Pressable>
            <Pressable
              style={styles.grow}
              onPress={() => nav.push({ name: "subscriptions" })}
              accessibilityRole="button"
              accessibilityLabel={t("home.subscriptions")}
            >
              <Card style={styles.shortcut}>
                <IconCircle glyph="repeat" />
                <AppText variant="heading" style={styles.shortcutTitle}>
                  {t("home.subscriptions")}
                </AppText>
              </Card>
            </Pressable>
          </Row>

          {month.spentAgorot > 0 ? (
            <Card>
              <AppText variant="heading">{t("home.byCategory")}</AppText>
              <View style={styles.flowBar}>
                {month.byCategory.map(({ category, agorot }: { category: Category; agorot: number }) => (
                  <View key={category} style={{ flex: agorot, backgroundColor: colors.category[category] }} />
                ))}
                <View style={{ flex: month.billsPaidAgorot, backgroundColor: colors.outline }} />
              </View>
              {month.billsPaidAgorot > 0 ? (
                <Row style={styles.between}>
                  <Row style={styles.legendHead}>
                    <View style={[styles.dot, { backgroundColor: colors.outline }]} />
                    <AppText>{t("home.billsPaid")}</AppText>
                  </Row>
                  <AppText variant="label">
                    {`${formatAgorot(month.billsPaidAgorot)} (${Math.round((month.billsPaidAgorot / month.spentAgorot) * 100)}%)`}
                  </AppText>
                </Row>
              ) : null}
              {month.byCategory.map(({ category, agorot }: { category: Category; agorot: number }) => (
                <Row key={category} style={styles.between}>
                  <Row style={styles.legendHead}>
                    <View style={[styles.dot, { backgroundColor: colors.category[category] }]} />
                    <AppText>{t(`category.${category}`)}</AppText>
                  </Row>
                  <AppText variant="label">
                    {`${formatAgorot(agorot)} (${Math.round((agorot / month.spentAgorot) * 100)}%)`}
                  </AppText>
                </Row>
              ))}
            </Card>
          ) : null}

          {goal ? (
            <Card>
              <Row style={styles.between}>
                <Row style={[styles.legendHead, styles.grow]}>
                  <IconCircle glyph="shield" />
                  <View style={styles.grow}>
                    <AppText variant="heading">{goal.name}</AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {goal.targetDate
                        ? t("goal.targetWithDate", { amount: formatAgorot(goal.targetAgorot), date: formatDate(goal.targetDate) })
                        : t("goal.target", { amount: formatAgorot(goal.targetAgorot) })}
                    </AppText>
                  </View>
                </Row>
                <AppText variant="heading" color={colors.accent} style={styles.fixed}>{`${goalPercent(goal)}%`}</AppText>
              </Row>
              <ProgressBar percent={goalPercent(goal)} label={goal.name} />
              <Row style={styles.between}>
                <AppText variant="caption" color={colors.textMuted}>
                  {t("goal.saved", { amount: formatAgorot(goal.savedAgorot) })}
                </AppText>
                {neededPerMonthAgorot(goal, today) !== null ? (
                  <AppText variant="caption" color={colors.textMuted}>
                    {t("goal.needPerMonth", { amount: formatAgorot(neededPerMonthAgorot(goal, today) ?? 0) })}
                  </AppText>
                ) : null}
              </Row>
              <AppText variant="label" color={colors.textMuted}>
                {t("goal.quickBoost")}
              </AppText>
              <Row style={styles.statRow}>
                <View style={styles.grow}>
                  <Button small variant="secondary" label={t("goal.move", { amount: "₪100" })} onPress={() => void moveMoney(goal.id, 10_000)} />
                </View>
                <View style={styles.grow}>
                  <Button small variant="secondary" label={t("goal.move", { amount: "₪500" })} onPress={() => void moveMoney(goal.id, 50_000)} />
                </View>
              </Row>
            </Card>
          ) : (
            <Card>
              <AppText variant="heading">{t("goal.noneTitle")}</AppText>
              <AppText color={colors.textMuted}>{t("goal.noneText")}</AppText>
              <Button small variant="accent" label={t("goal.create")} onPress={() => nav.push({ name: "goal" })} />
            </Card>
          )}

          <SectionTitle title={t("home.recent")} action={t("home.viewAll")} onAction={() => nav.setTab("history")} />
          {recent.length === 0 ? (
            <EmptyCard text={t("entries.empty")} />
          ) : (
            <Card>
              {recent.map((tx) => (
                <Pressable
                  key={tx.id}
                  onPress={() => nav.push({ name: "form", editing: { source: "transaction", id: tx.id } })}
                  accessibilityRole="button"
                  accessibilityLabel={`${tx.name}, ${formatAgorot(tx.amountAgorot)}`}
                >
                  <Row style={styles.recentRow}>
                    <IconCircle
                      glyph={tx.type === "income" ? "coins" : categoryGlyph(tx.category)}
                      tone={tx.type === "income" ? "green" : "accent"}
                    />
                    <NameAmount
                      style={styles.grow}
                      name={
                        <>
                          <AppText variant="heading">{tx.name}</AppText>
                          <AppText variant="caption" color={colors.textMuted}>
                            {`${formatDate(tx.date)} · ${tx.type === "income" ? t("kind.income") : t(`category.${tx.category}`)}`}
                          </AppText>
                        </>
                      }
                      amount={
                        <AppText variant="heading" color={tx.type === "income" ? colors.income : colors.text}>
                          {formatSigned(tx.type === "income" ? "+" : "-", tx.amountAgorot)}
                        </AppText>
                      }
                    />
                  </Row>
                </Pressable>
              ))}
            </Card>
          )}

          {remark ? (
            <Card style={styles.remark}>
              <AppText variant="heading">{t("home.observation")}</AppText>
              <AppText color={colors.textMuted}>
                {remark.kind === "lessThanLastMonth"
                  ? t("home.obsLess", { amount: formatAgorot(remark.agorot) })
                  : t("home.obsTop", { category: t(`category.${remark.category}`), n: remark.percent })}
              </AppText>
            </Card>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  statRow: { gap: spacing.md, alignItems: "stretch" },
  between: { justifyContent: "space-between", alignItems: "center", gap: spacing.md },
  grow: { flex: 1 },
  fixed: { flexShrink: 0 },
  shortcut: { padding: spacing.md },
  shortcutTitle: { fontSize: 15 },
  flowBar: { flexDirection: "row", height: 12, borderRadius: radius.pill, overflow: "hidden", backgroundColor: colors.surfaceLow },
  legendRow: { justifyContent: "space-between", alignItems: "stretch", gap: spacing.sm },
  legendItem: { flex: 1, justifyContent: "space-between", gap: spacing.xs },
  legendHead: { alignItems: "center", gap: spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendDot: { flexShrink: 0 },
  legendLabel: { flexShrink: 1 },
  recentRow: { alignItems: "center", gap: spacing.md, minHeight: 56 },
  remark: { backgroundColor: colors.accentSoft },
}));
