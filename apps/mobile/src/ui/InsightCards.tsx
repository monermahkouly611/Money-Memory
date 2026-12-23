import { StyleSheet, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { formatDate } from "../lib/dates";
import type { Insight } from "../lib/insights";
import { formatAgorot } from "../lib/money";
import { useNav } from "../nav/NavProvider";
import { spacing } from "../theme";

import type { IconName } from "./Icon";
import { IconCircle } from "./kit";
import { AppText, Button, Card, Row } from "./primitives";

const GLYPH: Record<Insight["kind"], IconName> = { priceUp: "trend", duplicateSub: "copy", chargedTwice: "question", looksMonthly: "repeat" };

type Translate = (key: string, params?: Record<string, string | number>) => string;

/** One sentence that describes an insight. The assistant uses it too. */
export function insightText(x: Insight, t: Translate): string {
  switch (x.kind) {
    case "priceUp":
      return t("insight.priceUp", { name: x.name, from: formatAgorot(x.fromAgorot), to: formatAgorot(x.toAgorot) });
    case "duplicateSub":
      return t("insight.duplicateSub", { name: x.name, amount: formatAgorot(x.yearlyAgorot) });
    case "chargedTwice":
      return t("insight.chargedTwice", { name: x.name, amount: formatAgorot(x.amountAgorot), date: formatDate(x.date) });
    case "looksMonthly":
      return t("insight.looksMonthly", { name: x.name, amount: formatAgorot(x.amountAgorot) });
  }
}

/** Things the app noticed. Each has one real action and a way to dismiss it for good. */
export function InsightCards({ insights, onDismiss }: { insights: readonly Insight[]; onDismiss: (id: string) => void }) {
  const { t } = useLocale();
  const nav = useNav();

  function actionOf(x: Insight): { label: string; run: () => void } {
    switch (x.kind) {
      case "priceUp":
      case "duplicateSub":
        return { label: t("insight.openSubs"), run: () => nav.push({ name: "subscriptions" }) };
      case "chargedTwice":
        return {
          label: t("insight.check"),
          run: () => nav.push({ name: "form", editing: { source: "transaction", id: x.transaction.id } }),
        };
      case "looksMonthly":
        return {
          label: t("insight.addBill"),
          run: () =>
            nav.push({
              name: "form",
              prefill: { kind: "bill", name: x.name, amountAgorot: x.amountAgorot, repeat: "monthly", date: x.nextDate },
            }),
        };
    }
  }

  if (insights.length === 0) return null;
  return (
    <View style={styles.list}>
      {insights.map((x) => {
        const action = actionOf(x);
        return (
          <Card key={x.id}>
            <Row style={styles.top}>
              <IconCircle glyph={GLYPH[x.kind]} tone="amber" />
              <View style={styles.grow}>
                <AppText>{insightText(x, t)}</AppText>
              </View>
            </Row>
            <Row style={styles.actions}>
              <View style={styles.grow}>
                <Button small variant="secondary" label={action.label} onPress={action.run} />
              </View>
              <View style={styles.grow}>
                <Button small variant="quiet" label={t("insight.dismiss")} onPress={() => onDismiss(x.id)} />
              </View>
            </Row>
          </Card>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.lg },
  top: { alignItems: "center", gap: spacing.md },
  grow: { flex: 1 },
  actions: { gap: spacing.sm },
});
