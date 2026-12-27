import { Alert, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { formatDate } from "../lib/dates";
import { priceIncrease } from "../lib/insights";
import { formatAgorot } from "../lib/money";
import { monthlyEquivalent, subscriptionStats, yearlyEquivalent } from "../lib/summary";
import type { Obligation } from "../lib/types";
import { useNav } from "../nav/NavProvider";
import { useEntries } from "../state/EntriesProvider";
import { spacing } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";
import { EmptyCard, Header, IconCircle, NameAmount, SectionTitle, StatCard, Tag, kindGlyph } from "../ui/kit";
import { AppText, Button, Card, ErrorState, LoadingState, Row, Screen } from "../ui/primitives";

export function SubscriptionsScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  const nav = useNav();
  const { obligations, cancelSubscription, restoreSubscription, loading, loadError, retry } = useEntries();
  const stats = subscriptionStats(obligations);

  function confirmCancel(item: Obligation) {
    Alert.alert(t("subs.cancelConfirm", { name: item.name }), t("subs.cancelNote"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("subs.markCancelled"), onPress: () => void cancelSubscription(item.id) },
    ]);
  }

  return (
    <Screen>
      <Header title={t("subs.title")} subtitle={t("subs.subtitle")} onBack={() => nav.pop()} />
      {loading ? <LoadingState /> : null}
      {!loading && loadError ? <ErrorState onRetry={retry} /> : null}
      {loading || loadError ? null : (
        <>
          <Card>
            <AppText variant="label" color={colors.textMuted}>
              {t("subs.monthly")}
            </AppText>
            <AppText variant="title" color={colors.accent}>
              {formatAgorot(stats.monthlyAgorot)}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {t("subs.yearlyHint", { amount: formatAgorot(stats.yearlyAgorot) })}
            </AppText>
          </Card>
          <Row style={styles.row}>
            <StatCard label={t("subs.active")} value={String(stats.active.length)} />
            <StatCard
              label={t("subs.nextRenewal")}
              value={stats.nextRenewal ? formatDate(stats.nextRenewal) : "—"}
            />
          </Row>

          <SectionTitle title={t("subs.activeTitle")} count={stats.active.length} />
          {stats.active.length === 0 ? (
            <EmptyCard text={t("subs.empty")} />
          ) : (
            stats.active.map((item) => {
              const up = priceIncrease(item, obligations);
              return (
              <Card key={item.id}>
                <Row style={styles.top}>
                  <IconCircle glyph={kindGlyph("subscription")} />
                  <NameAmount
                    style={styles.nameAmount}
                    name={
                      <>
                        <AppText variant="heading">{item.name}</AppText>
                        <Row style={styles.tags}>
                          <Tag label={t(`repeat.${item.repeat}`)} tone="accent" />
                          <AppText variant="caption" color={colors.textMuted}>
                            {t("subs.renews", { date: formatDate(item.dueDate) })}
                          </AppText>
                        </Row>
                      </>
                    }
                    amount={
                      <>
                        <AppText variant="heading">{formatAgorot(item.amountAgorot)}</AppText>
                        {item.repeat === "yearly" ? (
                          <AppText variant="caption" color={colors.textMuted}>
                            {t("subs.perMonth", { amount: formatAgorot(monthlyEquivalent(item)) })}
                          </AppText>
                        ) : null}
                      </>
                    }
                  />
                </Row>
                {up ? (
                  <Tag label={t("subs.priceUp", { from: formatAgorot(up.fromAgorot), to: formatAgorot(up.toAgorot) })} tone="amber" />
                ) : null}
                <Row style={styles.actions}>
                  <View style={styles.grow}>
                    <Button
                      small
                      variant="secondary"
                      label={t("subs.edit")}
                      onPress={() => nav.push({ name: "form", editing: { source: "obligation", id: item.id } })}
                    />
                  </View>
                  <View style={styles.grow}>
                    <Button small variant="danger" label={t("subs.markCancelled")} onPress={() => confirmCancel(item)} />
                  </View>
                </Row>
              </Card>
              );
            })
          )}

          {stats.cancelled.length > 0 ? (
            <>
              <SectionTitle title={t("subs.cancelledTitle")} count={stats.cancelled.length} />
              <Card style={styles.saved}>
                <AppText variant="heading" color={colors.income}>
                  {t("subs.saved", { amount: formatAgorot(stats.savedPerYearAgorot) })}
                </AppText>
              </Card>
              {stats.cancelled.map((item) => (
                <Card key={item.id}>
                  <Row style={styles.top}>
                    <IconCircle glyph={kindGlyph("subscription")} tone="neutral" />
                    <NameAmount
                      style={styles.nameAmount}
                      name={
                        <>
                          <AppText variant="heading">{item.name}</AppText>
                          <Row>
                            <Tag label={t("history.status.cancelled")} tone="neutral" />
                          </Row>
                        </>
                      }
                      amount={
                        <AppText variant="heading" color={colors.textMuted}>
                          {formatAgorot(yearlyEquivalent(item))}
                        </AppText>
                      }
                    />
                  </Row>
                  <Button small variant="secondary" label={t("subs.undo")} onPress={() => void restoreSubscription(item.id)} />
                </Card>
              ))}
            </>
          ) : null}

          <Button
            variant="accent"
            label={t("subs.add")}
            onPress={() => nav.push({ name: "form", prefill: { kind: "subscription", repeat: "monthly" } })}
          />
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { gap: spacing.md, alignItems: "stretch" },
  top: { alignItems: "center", gap: spacing.md },
  grow: { flex: 1, gap: spacing.xs },
  nameAmount: { flex: 1 },
  tags: { alignItems: "center", gap: spacing.sm },
  actions: { gap: spacing.sm },
  saved: { backgroundColor: colors.incomeSoft },
}));
