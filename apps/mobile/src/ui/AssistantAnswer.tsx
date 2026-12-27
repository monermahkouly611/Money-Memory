import { useEffect, type ReactNode } from "react";
import { AccessibilityInfo, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { hasFigure, type Answer } from "../lib/assistant";
import { formatDate } from "../lib/dates";
import { MONTHS_NEEDED } from "../lib/history";
import { formatAgorot, formatRounded } from "../lib/money";
import type { Intent } from "../lib/questions";
import { goalPercent, monthNumber, remainingAgorot } from "../lib/summary";
import { useNav } from "../nav/NavProvider";
import { makeStyles, useColors } from "../state/ThemeProvider";
import { spacing } from "../theme";
import { insightText } from "./InsightCards";
import { NameAmount, ProgressBar } from "./kit";
import { AppText, Button, Chip, ChipRow, Row } from "./primitives";

/** One piece of an answer. The same pieces are drawn and read out by screen readers. */
type Block =
  | { type: "heading"; text: string; late?: boolean }
  | { type: "text" | "muted" | "caption"; text: string }
  /** A name with its amount; `spread` keeps them at the two ends of one line. */
  | { type: "pair"; name: string; value: string; spread?: boolean }
  | { type: "progress"; name: string; value: string; percent: number; over?: boolean; goal?: boolean };

type Translate = ReturnType<typeof useLocale>["t"];

/** Answers that are estimates and carry the "not financial advice" line. */
const ESTIMATES: ReadonlyArray<Answer["intent"]> = ["left", "afford", "saveAmount", "rising", "limits", "subsYear"];

/** The label of a question as a chip. "Can I afford it?" has its own title. */
export function questionLabel(intent: Intent, t: Translate): string {
  return intent === "afford" ? t("afford.title") : t(`assistant.q.${intent}`);
}

function blocksFor(answer: Answer, t: Translate): Block[] {
  const heading = (text: string, late = false): Block => ({ type: "heading", text, late });
  const text = (value: string): Block => ({ type: "text", text: value });
  const muted = (value: string): Block => ({ type: "muted", text: value });
  const caption = (value: string): Block => ({ type: "caption", text: value });
  const pair = (name: string, value: string): Block => ({ type: "pair", name, value });
  const dated = (amountAgorot: number, date: string) => `${formatAgorot(amountAgorot)} · ${formatDate(date)}`;

  switch (answer.intent) {
    case "spending":
      return [
        heading(t("assistant.a.spending", { spent: formatAgorot(answer.spentAgorot), income: formatAgorot(answer.incomeAgorot) })),
        ...(answer.spentAgorot === 0 ? [muted(t("assistant.a.nothingYet"))] : []),
        ...(answer.billsPaidAgorot > 0
          ? [{ type: "pair", name: t("home.billsPaid"), value: formatAgorot(answer.billsPaidAgorot), spread: true } as const]
          : []),
        ...answer.rows.map(
          (row): Block => ({
            type: "pair",
            name: t(`category.${row.category}`),
            value: `${formatAgorot(row.agorot)} (${row.percent}%)`,
            spread: true,
          }),
        ),
      ];
    case "budget":
      if (answer.rows.length === 0) return [text(t("assistant.a.noBudget"))];
      return [
        heading(t("assistant.a.budget", { spent: formatAgorot(answer.spentAgorot), limit: formatAgorot(answer.limitAgorot) })),
        ...answer.rows.map(
          (row): Block => ({
            type: "progress",
            name: t(`category.${row.category}`),
            value: `${formatAgorot(row.spentAgorot)} / ${formatAgorot(row.limitAgorot ?? 0)}`,
            percent: row.usedPercent ?? 0,
            over: (row.usedPercent ?? 0) > 100,
          }),
        ),
      ];
    case "due":
      if (answer.overdue.length + answer.soon.length === 0) return [text(t("assistant.a.nothingDue"))];
      return [
        ...(answer.overdue.length > 0 ? [heading(t("assistant.a.overdue", { n: answer.overdue.length }), true)] : []),
        ...answer.overdue.map((o) => pair(o.name, dated(o.amountAgorot, o.dueDate))),
        ...(answer.soon.length > 0 ? [heading(t("assistant.a.soon", { n: answer.soon.length }))] : []),
        ...answer.soon.map((o) => pair(o.name, dated(o.amountAgorot, o.dueDate))),
        heading(t("assistant.a.total", { amount: formatAgorot(answer.totalAgorot) })),
      ];
    case "nextWeek": {
      const range = { from: formatDate(answer.from), to: formatDate(answer.to) };
      if (answer.payments.length === 0) return [text(t("assistant.a.weekNone", range))];
      return [
        heading(t("assistant.a.week", { ...range, amount: formatAgorot(answer.totalAgorot) })),
        ...answer.payments.map((p) => pair(p.obligation.name, dated(p.obligation.amountAgorot, p.date))),
      ];
    }
    case "owed":
      if (answer.items.length === 0) return [text(t("assistant.a.nobodyOwes"))];
      return [
        heading(t("assistant.a.owed", { amount: formatAgorot(answer.totalAgorot) })),
        ...answer.items.map((o) => pair(o.name, dated(o.amountAgorot, o.dueDate))),
      ];
    case "iOwe":
      if (answer.items.length === 0) return [text(t("assistant.a.noDebts"))];
      return [
        heading(t("assistant.a.iOwe", { amount: formatAgorot(answer.totalAgorot) })),
        ...answer.items.map((o) => pair(o.name, dated(remainingAgorot(o), o.dueDate))),
      ];
    case "goals":
      if (answer.goals.length === 0) return [text(t("assistant.a.noGoals"))];
      return answer.goals.map(
        (g): Block => ({
          type: "progress",
          name: g.name,
          value: `${formatAgorot(g.savedAgorot)} / ${formatAgorot(g.targetAgorot)}`,
          percent: goalPercent(g),
          goal: true,
        }),
      );
    case "subs":
      if (answer.stats.active.length === 0) return [text(t("assistant.a.noSubs"))];
      return [
        heading(
          t("assistant.a.subs", {
            monthly: formatAgorot(answer.stats.monthlyAgorot),
            yearly: formatAgorot(answer.stats.yearlyAgorot),
          }),
        ),
        ...answer.stats.active.map((o) => pair(o.name, formatAgorot(o.amountAgorot))),
      ];
    case "subsYear":
      if (answer.items.length === 0) return [text(t("assistant.a.noSubs"))];
      return [
        heading(t("assistant.a.subsYearly", { amount: formatAgorot(answer.totalAgorot) })),
        ...answer.items.map((x) => pair(x.name, formatAgorot(x.yearlyAgorot))),
        muted(t("assistant.a.todayPrices")),
      ];
    case "left":
      if (answer.forecast.incomeMissing) return [text(t("forecast.noIncomeText"))];
      return [
        heading(t("assistant.a.left", { amount: formatAgorot(answer.forecast.freeAgorot) })),
        muted(
          t("forecast.perDay", { amount: formatRounded(answer.forecast.perDayAgorot), date: formatDate(answer.forecast.endDate) }),
        ),
      ];
    case "afford":
    case "saveAmount": {
      if (answer.result === null) return [text(t(answer.intent === "afford" ? "assistant.a.affordHow" : "assistant.a.saveHow"))];
      if (answer.forecast.incomeMissing) return [text(t("forecast.noIncomeText"))];
      const { verdict, leftAgorot, usesHistory } = answer.result;
      const blocks = [
        heading(t(`afford.${verdict}`)),
        text(
          leftAgorot >= 0
            ? t("afford.left", { amount: formatAgorot(leftAgorot) })
            : t("afford.missing", { amount: formatAgorot(-leftAgorot) }),
        ),
        caption(`${t(`afford.why.${verdict}`)} ${usesHistory ? "" : t("afford.noHistory")}`.trim()),
      ];
      if (answer.intent === "saveAmount") {
        if (answer.leftAgorot !== null) blocks.push(text(t("assistant.a.saveMax", { amount: formatAgorot(answer.leftAgorot) })));
        if (answer.hasSavedGoals) blocks.push(muted(t("assistant.a.saveGoals")));
      }
      return blocks;
    }
    case "today":
      if (answer.items.length === 0) return [text(t("assistant.a.nothingToday"))];
      return [
        heading(t("assistant.a.today", { amount: formatAgorot(answer.totalAgorot) })),
        ...answer.items.map((x) => pair(x.name, formatAgorot(x.amountAgorot))),
      ];
    case "save":
      return [
        ...(answer.insights.length + answer.over.length === 0 ? [text(t("assistant.a.nothingToSave"))] : []),
        ...answer.insights.map((x) => text(`• ${insightText(x, t)}`)),
        ...answer.over.map((r) =>
          text(
            `• ${t("assistant.a.overBudget", { category: t(`category.${r.category}`), amount: formatAgorot(r.spentAgorot - (r.limitAgorot ?? 0)) })}`,
          ),
        ),
        ...(answer.subsYearlyAgorot > 0
          ? [muted(t("assistant.a.subsYearly", { amount: formatAgorot(answer.subsYearlyAgorot) }))]
          : []),
      ];
    case "rising": {
      const line = (x: { category: string; nowAgorot: number; usualAgorot: number }) =>
        pair(
          t(`category.${x.category}`),
          t("assistant.a.risingLine", { now: formatAgorot(x.nowAgorot), usual: formatAgorot(x.usualAgorot) }),
        );
      const last = answer.lastMonth;
      const blocks: Block[] = [];
      if (!answer.compared) blocks.push(text(t("assistant.a.needMonths", { need: MONTHS_NEEDED, have: answer.have })));
      if (last && last.lines.length > 0) {
        const month = t(`month.${monthNumber(last.month)}`);
        blocks.push(heading(t("assistant.a.risingMonth", { month, n: last.months })), ...last.lines.map(line));
      }
      if (answer.thisMonth.length > 0) blocks.push(heading(t("assistant.a.risingNow")), ...answer.thisMonth.map(line));
      if (answer.compared && !last?.lines.length && answer.thisMonth.length === 0) blocks.push(text(t("assistant.a.risingNone")));
      if (answer.payments.length > 0) {
        blocks.push(
          heading(t("assistant.a.risingPayments")),
          ...answer.payments.map((p) =>
            text(t("insight.priceUp", { name: p.name, from: formatAgorot(p.fromAgorot), to: formatAgorot(p.toAgorot) })),
          ),
        );
      }
      return blocks;
    }
    case "limits":
      if (answer.months === 0) return [text(t("assistant.a.needMonths", { need: MONTHS_NEEDED, have: answer.have }))];
      if (answer.rows.length === 0) return [text(t("assistant.a.limitsAll"))];
      return [
        heading(t("assistant.a.limits", { n: answer.months })),
        ...answer.rows.map((row) => pair(t(`category.${row.category}`), formatAgorot(row.agorot))),
      ];
    case "howAddBill":
      return [
        text(t("assistant.how.addBill", { bill: t("kind.bill"), repeat: t("form.repeat"), save: t("form.save") })),
      ];
    case "howReminders":
      return [text(t("assistant.how.reminders", { toggle: t("reminder.on") }))];
    case "howLanguage":
      return [text(t("assistant.how.language", { language: t("account.language") }))];
    case "howExport":
      return [text(t("assistant.how.export", { export: t("account.export") }))];
    case "howPayEarly":
      return [
        text(
          t("assistant.how.payEarly", { bills: t("home.billsDebts"), early: t("home.payEarly"), paid: t("home.markPaid") }),
        ),
      ];
    case "unsure":
      return [text(t("assistant.a.notSure"))];
    case "unknown":
      return [text(t("assistant.a.notKnown"))];
  }
}

export function AssistantAnswer({
  answer,
  monthNote,
  onAsk,
}: {
  answer: Answer;
  /** True when the question named another period than the current month. */
  monthNote: boolean;
  onAsk: (question: string, intent: Intent) => void;
}) {
  const { t } = useLocale();
  const colors = useColors();
  const styles = useStyles();
  const nav = useNav();
  const blocks: Block[] = [
    ...(monthNote ? [{ type: "muted", text: t("assistant.a.onlyThisMonth") } as const] : []),
    ...blocksFor(answer, t),
    ...(ESTIMATES.includes(answer.intent) && hasFigure(answer) ? [{ type: "caption", text: t("forecast.disclaimer") } as const] : []),
  ];

  // A new answer is read out once, when it appears.
  const spoken = blocks.map((b) => ("text" in b ? b.text : `${b.name}: ${b.value}`)).join(". ");
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(spoken);
    // Not again when the data or the language changes.
  }, []);

  function draw(block: Block, index: number): ReactNode {
    switch (block.type) {
      case "heading":
        return (
          <AppText key={index} variant="heading" color={block.late ? colors.error : undefined}>
            {block.text}
          </AppText>
        );
      case "text":
        return <AppText key={index}>{block.text}</AppText>;
      case "muted":
        return (
          <AppText key={index} color={colors.textMuted}>
            {block.text}
          </AppText>
        );
      case "caption":
        return (
          <AppText key={index} variant="caption" color={colors.textMuted}>
            {block.text}
          </AppText>
        );
      case "pair":
        return block.spread ? (
          <Row key={index} style={styles.line}>
            <AppText>{block.name}</AppText>
            <AppText variant="label">{block.value}</AppText>
          </Row>
        ) : (
          <NameAmount key={index} name={<AppText>{block.name}</AppText>} amount={<AppText variant="label">{block.value}</AppText>} />
        );
      case "progress":
        return (
          <View key={index} style={styles.gap}>
            {block.goal ? (
              <NameAmount
                name={<AppText variant="heading">{block.name}</AppText>}
                amount={<AppText variant="label">{block.value}</AppText>}
              />
            ) : (
              <Row style={styles.line}>
                <AppText>{block.name}</AppText>
                <AppText variant="label" color={block.over ? colors.error : colors.text}>
                  {block.value}
                </AppText>
              </Row>
            )}
            <ProgressBar percent={block.percent} tone={block.over ? "red" : "accent"} label={block.name} />
          </View>
        );
    }
  }

  /** The way to the screen the answer talks about. The assistant only shows; the person does the change there. */
  function action(): { label: string; onPress: () => void } | null {
    switch (answer.intent) {
      case "limits":
        return answer.rows.length === 0 ? null : { label: t("assistant.openPlan"), onPress: () => nav.setTab("plan") };
      case "howAddBill":
        return { label: t("debts.add.bills"), onPress: () => nav.push({ name: "form", prefill: { kind: "bill" } }) };
      case "howReminders":
      case "howLanguage":
      case "howExport":
        return { label: t("assistant.openAccount"), onPress: () => nav.push({ name: "account" }) };
      case "howPayEarly":
        return { label: t("home.billsDebts"), onPress: () => nav.push({ name: "billsDebts", tab: "bills" }) };
      default:
        return null;
    }
  }

  const button = action();
  return (
    <>
      {blocks.map(draw)}
      {button ? <Button small variant="secondary" label={button.label} onPress={button.onPress} /> : null}
      {answer.intent === "unsure" || answer.intent === "unknown" ? (
        <ChipRow>
          {answer.nearest.map((intent) => (
            <Chip
              key={intent}
              label={questionLabel(intent, t)}
              selected={false}
              onPress={() => onAsk(questionLabel(intent, t), intent)}
            />
          ))}
        </ChipRow>
      ) : null}
    </>
  );
}

const useStyles = makeStyles(() => ({
  line: { justifyContent: "space-between", gap: spacing.md },
  gap: { gap: spacing.sm },
}));
