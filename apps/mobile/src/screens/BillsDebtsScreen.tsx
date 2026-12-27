import { useState } from "react";
import { StyleSheet } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { todayISO } from "../lib/dates";
import { formatAgorot } from "../lib/money";
import { payState } from "../lib/pay";
import { debtStats } from "../lib/summary";
import type { EntryKind, Obligation } from "../lib/types";
import { useNav, type DebtsTab } from "../nav/NavProvider";
import { useEntries } from "../state/EntriesProvider";
import { spacing } from "../theme";
import { useColors } from "../state/ThemeProvider";
import { DueCard } from "../ui/DueCard";
import { EmptyCard, Header, SegmentedTabs, StatCard } from "../ui/kit";
import { AppText, Button, Card, ErrorState, LoadingState, Row, Screen } from "../ui/primitives";
import { useMarkDone } from "../ui/useMarkDone";
import { useRemind } from "../ui/useRemind";

const PRESET_KIND: Record<DebtsTab, EntryKind> = { bills: "bill", debts: "i_owe", owed: "owed_to_me" };

export function BillsDebtsScreen({ initialTab }: { initialTab?: DebtsTab }) {
  const colors = useColors();
  const { t } = useLocale();
  const nav = useNav();
  const remind = useRemind();
  const markDone = useMarkDone();
  const { obligations, loading, loadError, retry } = useEntries();
  const [tab, setTab] = useState<DebtsTab>(initialTab ?? "bills");
  const today = todayISO();
  const stats = debtStats(obligations);
  const list: Obligation[] = tab === "bills" ? stats.bills : tab === "debts" ? stats.debts : stats.owedToMe;
  const emptyText = t(`debts.empty.${tab}`);

  return (
    <Screen>
      <Header title={t("debts.title")} subtitle={t("debts.subtitle")} onBack={() => nav.pop()} />
      {loading ? <LoadingState /> : null}
      {!loading && loadError ? <ErrorState onRetry={retry} /> : null}
      {loading || loadError ? null : (
        <>
          <Card>
            <AppText variant="label" color={colors.textMuted}>
              {t("debts.net")}
            </AppText>
            <AppText variant="title" color={stats.netAgorot >= 0 ? colors.income : colors.error}>
              {formatAgorot(stats.netAgorot)}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {t("debts.netHint")}
            </AppText>
          </Card>
          <Row style={styles.row}>
            <StatCard label={t("debts.youOwe")} value={formatAgorot(stats.debtsAgorot)} valueColor={colors.error} />
            <StatCard label={t("debts.owedToYou")} value={formatAgorot(stats.owedToMeAgorot)} valueColor={colors.income} />
          </Row>
          <SegmentedTabs
            items={[
              { key: "bills" as const, label: `${t("debts.tab.bills")} (${stats.bills.length})` },
              { key: "debts" as const, label: `${t("debts.tab.debts")} (${stats.debts.length})` },
              { key: "owed" as const, label: `${t("debts.tab.owed")} (${stats.owedToMe.length})` },
            ]}
            value={tab}
            onChange={setTab}
          />
          {list.length === 0 ? (
            <EmptyCard text={emptyText} />
          ) : (
            list.map((item) => (
              <DueCard
                key={item.id}
                item={item}
                today={today}
                payStatus={payState(item, obligations, today)}
                onDone={markDone}
                onOpen={(o) => nav.push({ name: "form", editing: { source: "obligation", id: o.id } })}
                onRemind={item.kind === "owed_to_me" ? remind : undefined}
              />
            ))
          )}
          <Button
            variant="accent"
            label={t(`debts.add.${tab}`)}
            onPress={() => nav.push({ name: "form", prefill: { kind: PRESET_KIND[tab] } })}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ row: { gap: spacing.md, alignItems: "stretch" } });
