import { useState } from "react";
import { Pressable, Share, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { formatDate, monthKey, todayISO } from "../lib/dates";
import { formatAgorot, formatSigned } from "../lib/money";
import { paidOn, shiftMonth, summarizeMonthKey } from "../lib/summary";
import type { EditTarget, EntryKind, Obligation, Transaction } from "../lib/types";
import { useNav } from "../nav/NavProvider";
import { useEntries } from "../state/EntriesProvider";
import { spacing, TOUCH_TARGET } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";
import type { IconName } from "../ui/Icon";
import { EmptyCard, Header, IconCircle, NameAmount, Tag, categoryGlyph, kindGlyph } from "../ui/kit";
import { AppText, Button, Card, Chip, ChipRow, ErrorState, Field, LoadingState, Row, Screen, useDir } from "../ui/primitives";

type Filter = "all" | "expenses" | "income" | "bills";

interface Line {
  key: string;
  target: EditTarget;
  date: string;
  name: string;
  glyph: IconName;
  /** Second line: category or entry type. */
  detail: string;
  signedAgorot: number;
  /** Tag text for bills and debts: paid, cancelled or open. */
  status: "paid" | "cancelled" | "open" | null;
  group: Exclude<Filter, "all">;
  /** Part of the day's money in/out. Bills count only once paid. */
  counts: boolean;
  receivable: boolean;
}

function lineOfTransaction(tx: Transaction, categoryName: string, incomeName: string): Line {
  const income = tx.type === "income";
  return {
    key: `t-${tx.id}`,
    target: { source: "transaction", id: tx.id },
    date: tx.date,
    name: tx.name,
    glyph: income ? kindGlyph("income") : categoryGlyph(tx.category),
    detail: income ? incomeName : categoryName,
    signedAgorot: income ? tx.amountAgorot : -tx.amountAgorot,
    status: null,
    group: income ? "income" : "expenses",
    counts: true,
    receivable: income,
  };
}

function lineOfObligation(o: Obligation, kindName: string): Line {
  const receivable = o.kind === "owed_to_me";
  const kind: EntryKind = o.kind;
  return {
    key: `o-${o.id}`,
    target: { source: "obligation", id: o.id },
    // A paid bill sits on the day it was paid, the same day the totals count it.
    date: paidOn(o) ?? o.dueDate,
    name: o.name,
    glyph: kindGlyph(kind),
    detail: kindName,
    signedAgorot: receivable ? o.amountAgorot : -o.amountAgorot,
    status: o.cancelledAt ? "cancelled" : o.paidAt ? "paid" : "open",
    group: "bills",
    counts: o.paidAt !== null,
    receivable,
  };
}

export function HistoryScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  const dir = useDir();
  const nav = useNav();
  const { obligations, transactions, loading, loadError, retry } = useEntries();
  const [month, setMonth] = useState(monthKey(todayISO()));
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const monthLines: Line[] = [
    ...transactions
      .filter((tx) => monthKey(tx.date) === month)
      .map((tx) => lineOfTransaction(tx, t(`category.${tx.category}`), t("kind.income"))),
    ...obligations.filter((o) => monthKey(paidOn(o) ?? o.dueDate) === month).map((o) => lineOfObligation(o, t(`kind.${o.kind}`))),
  ];
  const needle = query.trim().toLowerCase();
  const searched = needle ? monthLines.filter((line) => line.name.toLowerCase().includes(needle)) : monthLines;
  const count = (group: Filter) => searched.filter((line) => group === "all" || line.group === group).length;
  const visible = searched
    .filter((line) => filter === "all" || line.group === filter)
    .sort((a, b) => b.date.localeCompare(a.date));

  const totals = summarizeMonthKey(transactions, obligations, month);
  const [yearText, monthText] = month.split("-");
  const monthName = `${t(`month.${Number(monthText)}`)} ${yearText ?? ""}`;

  const days: { date: string; lines: Line[] }[] = [];
  for (const line of visible) {
    const last = days[days.length - 1];
    if (last && last.date === line.date) last.lines.push(line);
    else days.push({ date: line.date, lines: [line] });
  }

  async function exportMonth() {
    const text = JSON.stringify(
      {
        month,
        transactions: transactions.filter((tx) => monthKey(tx.date) === month),
        obligations: obligations.filter((o) => monthKey(paidOn(o) ?? o.dueDate) === month),
        note: "Amounts are in agorot (100 agorot = 1 shekel).",
      },
      null,
      2,
    );
    try {
      await Share.share({ message: text, title: t("history.exportTitle") });
    } catch {
      // The person closed the share sheet.
    }
  }

  return (
    <Screen>
      <Header title={t("tab.history")} onBack={() => nav.setTab("home")} onAccount={() => nav.push({ name: "account" })} />
      {loading ? <LoadingState /> : null}
      {!loading && loadError ? <ErrorState onRetry={retry} /> : null}
      {loading || loadError ? null : (
        <>
          <Row style={styles.monthRow}>
            <Pressable
              onPress={() => setMonth(shiftMonth(month, -1))}
              accessibilityRole="button"
              accessibilityLabel={t("history.prevMonth")}
              style={styles.arrow}
            >
              <AppText variant="title" color={colors.accent} style={styles.center}>
                {dir.rtl ? "›" : "‹"}
              </AppText>
            </Pressable>
            <AppText variant="heading" style={styles.center}>
              {monthName}
            </AppText>
            <Pressable
              onPress={() => setMonth(shiftMonth(month, 1))}
              accessibilityRole="button"
              accessibilityLabel={t("history.nextMonth")}
              style={styles.arrow}
            >
              <AppText variant="title" color={colors.accent} style={styles.center}>
                {dir.rtl ? "‹" : "›"}
              </AppText>
            </Pressable>
          </Row>

          <Row style={styles.totals}>
            <Card style={styles.total}>
              <AppText variant="caption" color={colors.textMuted}>
                {t("history.inflow")}
              </AppText>
              <AppText variant="label" color={colors.income} fit style={styles.totalValue}>
                {formatAgorot(totals.incomeAgorot)}
              </AppText>
            </Card>
            <Card style={styles.total}>
              <AppText variant="caption" color={colors.textMuted}>
                {t("history.outflow")}
              </AppText>
              <AppText variant="label" color={colors.error} fit style={styles.totalValue}>
                {formatAgorot(totals.spentAgorot)}
              </AppText>
            </Card>
            <Card style={styles.total}>
              <AppText variant="caption" color={colors.textMuted}>
                {t("history.net")}
              </AppText>
              <AppText variant="label" color={totals.incomeAgorot - totals.spentAgorot >= 0 ? colors.accent : colors.error} fit style={styles.totalValue}>
                {formatAgorot(totals.incomeAgorot - totals.spentAgorot)}
              </AppText>
            </Card>
          </Row>

          <Field label={t("history.search")} value={query} onChangeText={setQuery} placeholder={t("history.searchPlaceholder")} />
          <ChipRow columns={2}>
            {(["all", "expenses", "income", "bills"] as const).map((key) => (
              <Chip key={key} label={`${t(`history.filter.${key}`)} (${count(key)})`} selected={filter === key} onPress={() => setFilter(key)} />
            ))}
          </ChipRow>

          {days.length === 0 ? (
            <EmptyCard text={t("history.empty")} />
          ) : (
            days.map((day) => {
              const net = day.lines.filter((l) => l.counts).reduce((sum, l) => sum + l.signedAgorot, 0);
              return (
                <View key={day.date} style={styles.day}>
                  <Row style={styles.dayHead}>
                    <AppText variant="label" color={colors.textMuted}>
                      {formatDate(day.date)}
                    </AppText>
                    <AppText variant="label" color={colors.textMuted}>
                      {formatAgorot(net)}
                    </AppText>
                  </Row>
                  <Card>
                    {day.lines.map((line) => (
                      <Pressable
                        key={line.key}
                        onPress={() => nav.push({ name: "form", editing: line.target })}
                        accessibilityRole="button"
                        accessibilityLabel={`${line.name}, ${line.detail}, ${formatAgorot(Math.abs(line.signedAgorot))}`}
                      >
                        <Row style={styles.line}>
                          <IconCircle glyph={line.glyph} tone={line.receivable ? "green" : "accent"} />
                          <NameAmount
                            style={styles.nameAmount}
                            name={
                              <>
                                <AppText variant="heading">{line.name}</AppText>
                                <Row style={styles.tags}>
                                  <AppText variant="caption" color={colors.textMuted}>
                                    {line.detail}
                                  </AppText>
                                  {line.status ? (
                                    <Tag
                                      label={t(`history.status.${line.status}`)}
                                      tone={line.status === "paid" ? "green" : line.status === "cancelled" ? "neutral" : "amber"}
                                    />
                                  ) : null}
                                </Row>
                              </>
                            }
                            amount={
                              <AppText variant="heading" color={line.receivable ? colors.income : colors.text}>
                                {formatSigned(line.signedAgorot >= 0 ? "+" : "-", Math.abs(line.signedAgorot))}
                              </AppText>
                            }
                          />
                        </Row>
                      </Pressable>
                    ))}
                  </Card>
                </View>
              );
            })
          )}

          <Card>
            <AppText variant="caption" color={colors.textMuted}>
              {t("history.footer", { n: visible.length })}
            </AppText>
            <Button variant="secondary" label={t("history.export")} onPress={() => void exportMonth()} />
            <Button variant="accent" label={t("history.quickAdd")} onPress={() => nav.push({ name: "sms" })} />
          </Card>
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  monthRow: { alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  arrow: { width: TOUCH_TARGET, height: TOUCH_TARGET, alignItems: "center", justifyContent: "center", borderRadius: TOUCH_TARGET / 2, backgroundColor: colors.surface },
  center: { textAlign: "center" },
  totalValue: { fontSize: 16 },
  totals: { gap: spacing.sm, alignItems: "stretch" },
  total: { flex: 1, gap: spacing.xs, padding: spacing.md },
  day: { gap: spacing.sm },
  dayHead: { justifyContent: "space-between" },
  line: { alignItems: "center", gap: spacing.md, minHeight: 60 },
  nameAmount: { flex: 1 },
  tags: { alignItems: "center", gap: spacing.sm },
}));
