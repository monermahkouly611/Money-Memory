import { Pressable, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { formatDate, todayISO } from "../lib/dates";
import { formatAgorot } from "../lib/money";
import { budgetRows, goalPercent, neededPerMonthAgorot, summarizeMonth } from "../lib/summary";
import { CATEGORIES, type Category } from "../lib/types";
import { useNav } from "../nav/NavProvider";
import { useEntries } from "../state/EntriesProvider";
import { usePlan } from "../state/PlanProvider";
import { spacing, TOUCH_TARGET } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";
import { EmptyCard, Header, IconCircle, ProgressBar, SectionTitle, categoryGlyph } from "../ui/kit";
import { AppText, Button, Card, ErrorState, LoadingState, Row, Screen } from "../ui/primitives";

const STEP_AGOROT = 5_000;

function StepButton({ glyph, label, onPress }: { glyph: string; label: string; onPress: () => void }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.step}>
      <AppText variant="heading" color={colors.accent} style={styles.center}>
        {glyph}
      </AppText>
    </Pressable>
  );
}

export function PlanScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  const nav = useNav();
  const { transactions, obligations } = useEntries();
  const { budgets, goals, loading, loadError, retry, setLimit, clearLimit, moveMoney } = usePlan();
  const today = todayISO();
  const month = summarizeMonth(transactions, obligations, today);
  const rows = budgetRows(CATEGORIES, budgets, month);
  const limited = rows.filter((row) => row.limitAgorot !== null);
  const totalLimit = limited.reduce((sum, row) => sum + (row.limitAgorot ?? 0), 0);
  const totalSpent = limited.reduce((sum, row) => sum + row.spentAgorot, 0);
  const totalPercent = totalLimit === 0 ? 0 : Math.round((totalSpent / totalLimit) * 100);

  /** First step starts at what is already spent, rounded up to the next 50 shekels (at least 50). */
  function raise(category: Category, current: number | null, spent: number) {
    if (current === null) {
      const start = Math.max(STEP_AGOROT, Math.ceil(spent / STEP_AGOROT) * STEP_AGOROT);
      void setLimit(category, start);
    } else {
      void setLimit(category, current + STEP_AGOROT);
    }
  }
  function lower(category: Category, current: number) {
    const next = current - STEP_AGOROT;
    if (next < STEP_AGOROT) void clearLimit(category);
    else void setLimit(category, next);
  }

  return (
    <Screen>
      <Header title={t("plan.title")} subtitle={t("plan.subtitle")} onBack={() => nav.setTab("home")} onAccount={() => nav.push({ name: "account" })} />
      {loading ? <LoadingState /> : null}
      {!loading && loadError ? <ErrorState onRetry={retry} /> : null}
      {loading || loadError ? null : (
        <>
          <Card>
            <AppText variant="label" color={colors.textMuted}>
              {t("plan.monthlyBudget")}
            </AppText>
            {limited.length === 0 ? (
              <AppText color={colors.textMuted}>{t("plan.noLimits")}</AppText>
            ) : (
              <>
                <AppText variant="title" color={totalSpent > totalLimit ? colors.error : colors.text}>
                  {`${formatAgorot(totalSpent)} / ${formatAgorot(totalLimit)}`}
                </AppText>
                <ProgressBar percent={totalPercent} tone={totalPercent > 100 ? "red" : "accent"} label={t("plan.monthlyBudget")} />
                <AppText variant="caption" color={colors.textMuted}>
                  {totalSpent > totalLimit
                    ? t("plan.over", { amount: formatAgorot(totalSpent - totalLimit) })
                    : t("plan.left", { amount: formatAgorot(totalLimit - totalSpent) })}
                </AppText>
              </>
            )}
          </Card>

          <SectionTitle title={t("plan.envelopes")} />
          {rows.map((row) => {
            const over = row.limitAgorot !== null && row.spentAgorot > row.limitAgorot;
            return (
              <Card key={row.category}>
                <Row style={styles.between}>
                  <Row style={[styles.head, styles.textSide]}>
                    <IconCircle glyph={categoryGlyph(row.category)} />
                    <View style={styles.grow}>
                      <AppText variant="heading">{t(`category.${row.category}`)}</AppText>
                      <AppText variant="caption" color={over ? colors.error : colors.textMuted}>
                        {row.limitAgorot === null
                          ? t("plan.spentNoLimit", { amount: formatAgorot(row.spentAgorot) })
                          : t("plan.spentOf", { spent: formatAgorot(row.spentAgorot), limit: formatAgorot(row.limitAgorot) })}
                      </AppText>
                    </View>
                  </Row>
                  <Row style={[styles.head, styles.steps]}>
                    {row.limitAgorot !== null ? (
                      <StepButton glyph="−" label={t("plan.lower", { category: t(`category.${row.category}`) })} onPress={() => lower(row.category, row.limitAgorot ?? 0)} />
                    ) : null}
                    <StepButton glyph="+" label={t("plan.raise", { category: t(`category.${row.category}`) })} onPress={() => raise(row.category, row.limitAgorot, row.spentAgorot)} />
                  </Row>
                </Row>
                {row.limitAgorot !== null ? (
                  <ProgressBar percent={row.usedPercent ?? 0} tone={over ? "red" : "accent"} label={t(`category.${row.category}`)} />
                ) : null}
              </Card>
            );
          })}
          <AppText variant="caption" color={colors.textSubtle}>
            {t("plan.stepHint")}
          </AppText>

          <SectionTitle title={t("plan.goals")} count={goals.length} />
          {goals.length === 0 ? (
            <EmptyCard text={t("goal.noneText")} />
          ) : (
            goals.map((goal) => (
              <Card key={goal.id}>
                <Pressable
                  onPress={() => nav.push({ name: "goal", editing: goal.id })}
                  accessibilityRole="button"
                  accessibilityLabel={goal.name}
                >
                  <Row style={styles.between}>
                    <View style={styles.grow}>
                      <AppText variant="heading">{goal.name}</AppText>
                      <AppText variant="caption" color={colors.textMuted}>
                        {goal.targetDate
                          ? t("goal.targetWithDate", { amount: formatAgorot(goal.targetAgorot), date: formatDate(goal.targetDate) })
                          : t("goal.target", { amount: formatAgorot(goal.targetAgorot) })}
                      </AppText>
                    </View>
                    <AppText variant="heading" color={colors.accent}>{`${goalPercent(goal)}%`}</AppText>
                  </Row>
                </Pressable>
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
                <Row style={styles.head}>
                  <View style={styles.grow}>
                    <Button small variant="secondary" label={t("goal.move", { amount: "₪100" })} onPress={() => void moveMoney(goal.id, 10_000)} />
                  </View>
                  <View style={styles.grow}>
                    <Button small variant="secondary" label={t("goal.move", { amount: "₪500" })} onPress={() => void moveMoney(goal.id, 50_000)} />
                  </View>
                  <View style={styles.grow}>
                    <Button
                      small
                      variant="danger"
                      label={t("goal.take", { amount: "₪100" })}
                      disabled={goal.savedAgorot <= 0}
                      onPress={() => void moveMoney(goal.id, -10_000)}
                    />
                  </View>
                </Row>
              </Card>
            ))
          )}
          <Button variant="accent" label={t("goal.create")} onPress={() => nav.push({ name: "goal" })} />
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  between: { alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  head: { alignItems: "center", gap: spacing.sm },
  grow: { flex: 1, gap: spacing.xs },
  textSide: { flex: 1 },
  steps: { flexShrink: 0 },
  center: { textAlign: "center" },
  step: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    borderRadius: TOUCH_TARGET / 2,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
}));
