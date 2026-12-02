import { Pressable, StyleSheet, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { formatDate } from "../lib/dates";
import { formatAgorot } from "../lib/money";
import type { EditTarget } from "../lib/types";
import { useEntries } from "../state/EntriesProvider";
import { colors, spacing } from "../theme";
import { AppText, BackButton, Card, ErrorState, LoadingState, Row, Screen } from "../ui/primitives";

interface Item {
  key: string;
  target: EditTarget;
  name: string;
  kindLabel: string;
  date: string;
  amount: string;
  positive: boolean;
  done: boolean;
}

export function EntriesScreen({ onEdit, onBack }: { onEdit: (target: EditTarget) => void; onBack: () => void }) {
  const { t } = useLocale();
  const { obligations, transactions, loading, loadError, retry } = useEntries();

  const items: Item[] = [
    ...obligations.map<Item>((o) => ({
      key: `o-${o.id}`,
      target: { source: "obligation", id: o.id },
      name: o.name,
      kindLabel: t(`kind.${o.kind}`),
      date: o.dueDate,
      amount: formatAgorot(o.amountAgorot),
      positive: o.kind === "owed_to_me",
      done: o.paidAt !== null,
    })),
    ...transactions.map<Item>((tx) => ({
      key: `t-${tx.id}`,
      target: { source: "transaction", id: tx.id },
      name: tx.name,
      kindLabel: t(`kind.${tx.type}`),
      date: tx.date,
      amount: formatAgorot(tx.amountAgorot),
      positive: tx.type === "income",
      done: false,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Screen>
      <BackButton onPress={onBack} />
      <AppText variant="display">{t("entries.title")}</AppText>
      {loading ? (
        <LoadingState />
      ) : loadError ? (
        <ErrorState onRetry={retry} />
      ) : items.length === 0 ? (
        <Card>
          <AppText color={colors.textMuted}>{t("entries.empty")}</AppText>
        </Card>
      ) : (
        items.map((item) => (
          <Pressable
            key={item.key}
            onPress={() => onEdit(item.target)}
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${item.kindLabel}, ${formatDate(item.date)}, ${item.positive ? "+" : ""}${item.amount}`}
          >
            <Card>
              <Row style={styles.between}>
                <View style={styles.grow}>
                  <AppText variant="heading">{item.name}</AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {`${item.kindLabel} · ${formatDate(item.date)}${item.done ? ` · ${t("entries.paid")}` : ""}`}
                  </AppText>
                </View>
                <AppText variant="heading" color={item.positive ? colors.income : colors.text}>
                  {`${item.positive ? "+" : ""}${item.amount}`}
                </AppText>
              </Row>
            </Card>
          </Pressable>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { justifyContent: "space-between", gap: spacing.md },
  grow: { flex: 1 },
});
