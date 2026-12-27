import { useState } from "react";
import { TextInput, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { answerFor, type Answer } from "../lib/assistant";
import { formatDate, todayISO } from "../lib/dates";
import { formatAgorot, formatRounded } from "../lib/money";
import { amountInQuestion, detectIntent, SUGGESTED, type Intent } from "../lib/questions";
import { goalPercent, remainingAgorot } from "../lib/summary";
import { useNav } from "../nav/NavProvider";
import { useEntries } from "../state/EntriesProvider";
import { usePlan } from "../state/PlanProvider";
import { radius, spacing } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";
import { insightText } from "../ui/InsightCards";
import { Header, NameAmount, ProgressBar } from "../ui/kit";
import { AppText, Button, Card, Chip, ChipRow, Row, Screen, useDir } from "../ui/primitives";

interface Turn {
  id: number;
  question: string;
  answer: Answer;
}

export function AssistantScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  const dir = useDir();
  const nav = useNav();
  const { obligations, transactions } = useEntries();
  const { budgets, goals } = usePlan();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");

  function ask(question: string, intent: Intent | "help") {
    const answer = answerFor(intent, { today: todayISO(), obligations, transactions, budgets, goals }, amountInQuestion(question));
    setTurns((prev) => [...prev, { id: prev.length, question, answer }]);
  }

  function send() {
    const question = text.trim();
    if (question.length === 0) return;
    setText("");
    ask(question, detectIntent(question) ?? "help");
  }

  return (
    <Screen>
      <Header title={t("assistant.title")} subtitle={t("assistant.subtitle")} onBack={() => nav.setTab("home")} onAccount={() => nav.push({ name: "account" })} />
      <Card style={styles.intro}>
        <AppText>{t("assistant.hello")}</AppText>
        <AppText variant="caption" color={colors.textMuted}>
          {t("assistant.onDevice")}
        </AppText>
      </Card>

      {turns.map((turn) => (
        <View key={turn.id} style={styles.turn}>
          <View style={[styles.question, dir.rtl ? styles.alignEnd : styles.alignStart]}>
            <AppText color={colors.onPrimary}>{turn.question}</AppText>
          </View>
          <Card>
            <AnswerView answer={turn.answer} />
          </Card>
        </View>
      ))}

      <AppText variant="label" color={colors.textMuted}>
        {t("assistant.try")}
      </AppText>
      <ChipRow>
        {SUGGESTED.map((intent) => (
          <Chip key={intent} label={t(`assistant.q.${intent}`)} selected={false} onPress={() => ask(t(`assistant.q.${intent}`), intent)} />
        ))}
      </ChipRow>

      <Row style={styles.inputRow}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={t("assistant.placeholder")}
          placeholderTextColor={colors.textSubtle}
          accessibilityLabel={t("assistant.placeholder")}
          onSubmitEditing={send}
          returnKeyType="send"
          style={[styles.input, dir.textAlign]}
        />
        <View style={styles.send}>
          <Button small label={t("assistant.send")} onPress={send} disabled={text.trim().length === 0} />
        </View>
      </Row>
    </Screen>
  );
}

function AnswerView({ answer }: { answer: Answer }) {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  switch (answer.intent) {
    case "spending":
      return (
        <>
          <AppText variant="heading">{t("assistant.a.spending", { spent: formatAgorot(answer.spentAgorot), income: formatAgorot(answer.incomeAgorot) })}</AppText>
          {answer.spentAgorot === 0 ? <AppText color={colors.textMuted}>{t("assistant.a.nothingYet")}</AppText> : null}
          {answer.billsPaidAgorot > 0 ? (
            <Row style={styles.line}>
              <AppText>{t("home.billsPaid")}</AppText>
              <AppText variant="label">{formatAgorot(answer.billsPaidAgorot)}</AppText>
            </Row>
          ) : null}
          {answer.rows.map((row) => (
            <Row key={row.category} style={styles.line}>
              <AppText>{t(`category.${row.category}`)}</AppText>
              <AppText variant="label">{`${formatAgorot(row.agorot)} (${row.percent}%)`}</AppText>
            </Row>
          ))}
        </>
      );
    case "budget":
      return answer.rows.length === 0 ? (
        <AppText>{t("assistant.a.noBudget")}</AppText>
      ) : (
        <>
          <AppText variant="heading">{t("assistant.a.budget", { spent: formatAgorot(answer.spentAgorot), limit: formatAgorot(answer.limitAgorot) })}</AppText>
          {answer.rows.map((row) => (
            <View key={row.category} style={styles.gap}>
              <Row style={styles.line}>
                <AppText>{t(`category.${row.category}`)}</AppText>
                <AppText variant="label" color={(row.usedPercent ?? 0) > 100 ? colors.error : colors.text}>
                  {`${formatAgorot(row.spentAgorot)} / ${formatAgorot(row.limitAgorot ?? 0)}`}
                </AppText>
              </Row>
              <ProgressBar percent={row.usedPercent ?? 0} tone={(row.usedPercent ?? 0) > 100 ? "red" : "accent"} label={t(`category.${row.category}`)} />
            </View>
          ))}
        </>
      );
    case "due":
      return answer.overdue.length + answer.soon.length === 0 ? (
        <AppText>{t("assistant.a.nothingDue")}</AppText>
      ) : (
        <>
          {answer.overdue.length > 0 ? <AppText variant="heading" color={colors.error}>{t("assistant.a.overdue", { n: answer.overdue.length })}</AppText> : null}
          {answer.overdue.map((o) => (
            <NameAmount
              key={o.id}
              name={<AppText>{o.name}</AppText>}
              amount={<AppText variant="label">{`${formatAgorot(o.amountAgorot)} · ${formatDate(o.dueDate)}`}</AppText>}
            />
          ))}
          {answer.soon.length > 0 ? <AppText variant="heading">{t("assistant.a.soon", { n: answer.soon.length })}</AppText> : null}
          {answer.soon.map((o) => (
            <NameAmount
              key={o.id}
              name={<AppText>{o.name}</AppText>}
              amount={<AppText variant="label">{`${formatAgorot(o.amountAgorot)} · ${formatDate(o.dueDate)}`}</AppText>}
            />
          ))}
        </>
      );
    case "owed":
      return answer.items.length === 0 ? (
        <AppText>{t("assistant.a.nobodyOwes")}</AppText>
      ) : (
        <>
          <AppText variant="heading">{t("assistant.a.owed", { amount: formatAgorot(answer.totalAgorot) })}</AppText>
          {answer.items.map((o) => (
            <NameAmount
              key={o.id}
              name={<AppText>{o.name}</AppText>}
              amount={<AppText variant="label">{`${formatAgorot(o.amountAgorot)} · ${formatDate(o.dueDate)}`}</AppText>}
            />
          ))}
        </>
      );
    case "goals":
      return answer.goals.length === 0 ? (
        <AppText>{t("assistant.a.noGoals")}</AppText>
      ) : (
        <>
          {answer.goals.map((g) => (
            <View key={g.id} style={styles.gap}>
              <NameAmount
                name={<AppText variant="heading">{g.name}</AppText>}
                amount={<AppText variant="label">{`${formatAgorot(g.savedAgorot)} / ${formatAgorot(g.targetAgorot)}`}</AppText>}
              />
              <ProgressBar percent={goalPercent(g)} label={g.name} />
            </View>
          ))}
        </>
      );
    case "subs":
      return answer.stats.active.length === 0 ? (
        <AppText>{t("assistant.a.noSubs")}</AppText>
      ) : (
        <>
          <AppText variant="heading">
            {t("assistant.a.subs", { monthly: formatAgorot(answer.stats.monthlyAgorot), yearly: formatAgorot(answer.stats.yearlyAgorot) })}
          </AppText>
          {answer.stats.active.map((o) => (
            <NameAmount
              key={o.id}
              name={<AppText>{o.name}</AppText>}
              amount={<AppText variant="label">{formatAgorot(o.amountAgorot)}</AppText>}
            />
          ))}
        </>
      );
    case "left":
      return answer.forecast.incomeMissing ? (
        <AppText>{t("forecast.noIncomeText")}</AppText>
      ) : (
        <>
          <AppText variant="heading">{t("assistant.a.left", { amount: formatAgorot(answer.forecast.freeAgorot) })}</AppText>
          <AppText color={colors.textMuted}>
            {t("forecast.perDay", { amount: formatRounded(answer.forecast.perDayAgorot), date: formatDate(answer.forecast.endDate) })}
          </AppText>
        </>
      );
    case "afford":
      if (answer.result === null) return <AppText>{t("assistant.a.affordHow")}</AppText>;
      if (answer.forecast.incomeMissing) return <AppText>{t("forecast.noIncomeText")}</AppText>;
      return (
        <>
          <AppText variant="heading">{t(`afford.${answer.result.verdict}`)}</AppText>
          <AppText>
            {answer.result.leftAgorot >= 0
              ? t("afford.left", { amount: formatAgorot(answer.result.leftAgorot) })
              : t("afford.missing", { amount: formatAgorot(-answer.result.leftAgorot) })}
          </AppText>
          <AppText variant="caption" color={colors.textMuted}>
            {`${t(`afford.why.${answer.result.verdict}`)} ${answer.result.usesHistory ? "" : t("afford.noHistory")}`.trim()}
          </AppText>
        </>
      );
    case "today":
      return answer.items.length === 0 ? (
        <AppText>{t("assistant.a.nothingToday")}</AppText>
      ) : (
        <>
          <AppText variant="heading">{t("assistant.a.today", { amount: formatAgorot(answer.totalAgorot) })}</AppText>
          {answer.items.map((x) => (
            <NameAmount
              key={x.id}
              name={<AppText>{x.name}</AppText>}
              amount={<AppText variant="label">{formatAgorot(x.amountAgorot)}</AppText>}
            />
          ))}
        </>
      );
    case "iOwe":
      return answer.items.length === 0 ? (
        <AppText>{t("assistant.a.noDebts")}</AppText>
      ) : (
        <>
          <AppText variant="heading">{t("assistant.a.iOwe", { amount: formatAgorot(answer.totalAgorot) })}</AppText>
          {answer.items.map((o) => (
            <NameAmount
              key={o.id}
              name={<AppText>{o.name}</AppText>}
              amount={<AppText variant="label">{`${formatAgorot(remainingAgorot(o))} · ${formatDate(o.dueDate)}`}</AppText>}
            />
          ))}
        </>
      );
    case "save":
      return (
        <>
          {answer.insights.length + answer.over.length === 0 ? <AppText>{t("assistant.a.nothingToSave")}</AppText> : null}
          {answer.insights.map((x) => (
            <AppText key={x.id}>{`• ${insightText(x, t)}`}</AppText>
          ))}
          {answer.over.map((r) => (
            <AppText key={r.category}>
              {`• ${t("assistant.a.overBudget", { category: t(`category.${r.category}`), amount: formatAgorot(r.spentAgorot - (r.limitAgorot ?? 0)) })}`}
            </AppText>
          ))}
          {answer.subsYearlyAgorot > 0 ? (
            <AppText color={colors.textMuted}>{t("assistant.a.subsYearly", { amount: formatAgorot(answer.subsYearlyAgorot) })}</AppText>
          ) : null}
        </>
      );
    case "unsure":
    case "unknown":
      return <AppText>{t("assistant.a.notKnown")}</AppText>;
  }
}

const useStyles = makeStyles((colors) => ({
  intro: { backgroundColor: colors.accentSoft },
  turn: { gap: spacing.sm },
  question: { backgroundColor: colors.accent, borderRadius: radius.lg, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, maxWidth: "85%" },
  alignStart: { alignSelf: "flex-start" },
  alignEnd: { alignSelf: "flex-end" },
  line: { justifyContent: "space-between", gap: spacing.md },
  gap: { gap: spacing.sm },
  inputRow: { alignItems: "center", gap: spacing.sm },
  send: { flexShrink: 0 },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    color: colors.text,
  },
}));
