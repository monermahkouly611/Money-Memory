import { StyleSheet, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { diffDays, formatDate, todayISO } from "../lib/dates";
import { formatAgorot } from "../lib/money";
import { groupObligations, summarizeMonth } from "../lib/summary";
import type { Category, Obligation } from "../lib/types";
import { useEntries } from "../state/EntriesProvider";
import { colors, radius, spacing } from "../theme";
import { AppText, Button, Card, ErrorState, LanguageSwitcher, LoadingState, Row, Screen } from "../ui/primitives";

function DueRow({ item, today, onDone }: { item: Obligation; today: string; onDone: (id: string) => void }) {
  const { t } = useLocale();
  const days = diffDays(item.dueDate, today);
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
  const receivable = item.kind === "owed_to_me";
  return (
    <Card>
      <Row style={styles.between}>
        <View style={styles.grow}>
          <AppText variant="heading">{item.name}</AppText>
          <AppText variant="caption" color={days < 0 ? colors.error : colors.textMuted}>
            {status}
          </AppText>
        </View>
        <AppText variant="heading" color={receivable ? colors.income : colors.text}>
          {`${receivable ? "+" : ""}${formatAgorot(item.amountAgorot)}`}
        </AppText>
      </Row>
      <Button
        small
        variant={days < 0 && !receivable ? "danger" : receivable ? "secondary" : "accent"}
        label={receivable ? t("home.markReceived") : t("home.markPaid")}
        onPress={() => onDone(item.id)}
      />
    </Card>
  );
}

function Section({
  title,
  items,
  today,
  onDone,
}: {
  title: string;
  items: Obligation[];
  today: string;
  onDone: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <View style={styles.section}>
      <AppText variant="heading">{`${title} (${items.length})`}</AppText>
      {items.map((item) => (
        <DueRow key={item.id} item={item} today={today} onDone={onDone} />
      ))}
    </View>
  );
}

export function HomeScreen() {
  const { t } = useLocale();
  const { obligations, transactions, markDone, loading, loadError, retry } = useEntries();
  const today = todayISO();
  const groups = groupObligations(obligations, today);
  const month = summarizeMonth(transactions, today);
  const nothingOpen = groups.overdue.length + groups.next7.length + groups.later.length === 0;
  const maxCategory = month.byCategory[0]?.agorot ?? 1;

  return (
    <Screen>
      <LanguageSwitcher />
      <AppText variant="display">{t("home.thisMonth")}</AppText>
      {loading ? <LoadingState /> : null}
      {!loading && loadError ? <ErrorState onRetry={retry} /> : null}
      {loading || loadError ? null : (
        <>

      <Row style={styles.summaryRow}>
        <Card style={styles.summaryCard}>
          <AppText variant="label" color={colors.textMuted}>
            {t("home.income")}
          </AppText>
          <AppText variant="title" color={colors.income}>
            {formatAgorot(month.incomeAgorot)}
          </AppText>
        </Card>
        <Card style={styles.summaryCard}>
          <AppText variant="label" color={colors.textMuted}>
            {t("home.spent")}
          </AppText>
          <AppText variant="title" color={colors.accent}>
            {formatAgorot(month.spentAgorot)}
          </AppText>
        </Card>
      </Row>

      {month.byCategory.length > 0 ? (
        <Card>
          <AppText variant="heading">{t("home.byCategory")}</AppText>
          {month.byCategory.map(({ category, agorot }: { category: Category; agorot: number }) => (
            <View key={category} style={styles.barBlock}>
              <Row style={styles.between}>
                <AppText variant="label">{t(`category.${category}`)}</AppText>
                <AppText variant="label">{formatAgorot(agorot)}</AppText>
              </Row>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${Math.max(4, Math.round((agorot / maxCategory) * 100))}%` }]} />
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      <Section title={t("home.overdue")} items={groups.overdue} today={today} onDone={markDone} />
      <Section title={t("home.next7")} items={groups.next7} today={today} onDone={markDone} />
      <Section title={t("home.later")} items={groups.later} today={today} onDone={markDone} />
      {nothingOpen ? (
        <Card>
          <AppText color={colors.textMuted}>{t("home.nothingDue")}</AppText>
        </Card>
      ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { justifyContent: "space-between", gap: spacing.md },
  grow: { flex: 1 },
  summaryRow: { gap: spacing.md },
  summaryCard: { flex: 1 },
  section: { gap: spacing.md },
  barBlock: { gap: 6 },
  barTrack: { height: 8, borderRadius: radius.pill, backgroundColor: colors.accentSoft, overflow: "hidden" },
  barFill: { height: 8, borderRadius: radius.pill, backgroundColor: colors.accent },
});
