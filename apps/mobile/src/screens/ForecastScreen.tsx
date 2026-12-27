import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { formatDate, todayISO } from "../lib/dates";
import { canAfford, forecastMonth } from "../lib/forecast";
import { formatAgorot, formatRounded, parseAmountToAgorot } from "../lib/money";
import { useNav } from "../nav/NavProvider";
import { useEntries } from "../state/EntriesProvider";
import { spacing } from "../theme";
import { useColors } from "../state/ThemeProvider";
import { BalanceChart } from "../ui/BalanceChart";
import { EmptyCard, Header, IconCircle, NameAmount, SectionTitle, Tag, kindGlyph } from "../ui/kit";
import { LeftToSpendCard } from "../ui/LeftToSpendCard";
import { useCountUp } from "../ui/motion";
import { AppText, Card, ErrorState, Field, LoadingState, Row, Screen } from "../ui/primitives";

/** What the rest of the month looks like, and what a purchase would do to it. Everything is calculated on the phone. */
export function ForecastScreen() {
  const colors = useColors();
  const { t } = useLocale();
  const nav = useNav();
  const { obligations, transactions, loading, loadError, retry } = useEntries();
  const [price, setPrice] = useState("");
  const today = todayISO();
  const forecast = useMemo(() => forecastMonth(transactions, obligations, today), [transactions, obligations, today]);
  const shown = useCountUp(forecast.endAgorot);
  const priceAgorot = parseAmountToAgorot(price);
  const answer = priceAgorot === null ? null : canAfford(forecast, priceAgorot);
  const due = forecast.points.flatMap((p) => p.due);
  const usual = forecast.usualPerDayAgorot;

  return (
    <Screen>
      <Header title={t("forecast.title")} subtitle={t("forecast.subtitle", { date: formatDate(forecast.endDate) })} onBack={() => nav.pop()} />
      {loading ? <LoadingState /> : null}
      {!loading && loadError ? <ErrorState onRetry={retry} /> : null}
      {loading || loadError ? null : forecast.incomeMissing ? (
        <LeftToSpendCard forecast={forecast} />
      ) : (
        <>
          <Card>
            <AppText variant="label" color={colors.textMuted}>
              {usual === null ? t("forecast.endBills") : t("forecast.end")}
            </AppText>
            <AppText variant="hero" color={forecast.endAgorot < 0 ? colors.error : colors.text} fit>
              {formatAgorot(shown)}
            </AppText>
            <BalanceChart points={forecast.points} />
            <AppText variant="caption" color={colors.textMuted}>
              {usual === null
                ? t("forecast.needHistory", { n: forecast.historyDaysMissing })
                : t("forecast.usual", { amount: formatRounded(usual) })}
            </AppText>
          </Card>

          <Card>
            <AppText variant="heading">{t("afford.title")}</AppText>
            <Field
              label={t("afford.price")}
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
              placeholder="0"
              error={price.trim() !== "" && priceAgorot === null ? t("form.errAmount") : null}
            />
            {answer && priceAgorot !== null ? (
              <View accessibilityLiveRegion="polite" style={styles.answer}>
                <Tag
                  label={t(`afford.${answer.verdict}`)}
                  tone={answer.verdict === "yes" ? "green" : answer.verdict === "tight" ? "amber" : "red"}
                />
                <AppText>
                  {answer.leftAgorot >= 0
                    ? t("afford.left", { amount: formatAgorot(answer.leftAgorot) })
                    : t("afford.missing", { amount: formatAgorot(-answer.leftAgorot) })}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {`${t(`afford.why.${answer.verdict}`)} ${answer.usesHistory ? "" : t("afford.noHistory")}`.trim()}
                </AppText>
              </View>
            ) : null}
          </Card>

          <SectionTitle title={t("forecast.dueList")} />
          {due.length === 0 ? (
            <EmptyCard text={t("forecast.nothingLeft")} />
          ) : (
            <Card>
              {due.map(({ obligation: o, date }) => (
                <Row key={`${o.id}-${date}`} style={styles.line}>
                  <IconCircle glyph={kindGlyph(o.kind)} tone={date < today ? "red" : "accent"} />
                  <NameAmount
                    style={styles.nameAmount}
                    name={
                      <>
                        <AppText variant="heading">{o.name}</AppText>
                        <AppText variant="caption" color={date < today ? colors.error : colors.textMuted}>
                          {formatDate(date)}
                        </AppText>
                      </>
                    }
                    amount={<AppText variant="heading">{formatAgorot(o.amountAgorot)}</AppText>}
                  />
                </Row>
              ))}
            </Card>
          )}
          <AppText variant="caption" color={colors.textSubtle}>
            {t("forecast.disclaimer")}
          </AppText>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  answer: { gap: spacing.sm },
  line: { alignItems: "center", gap: spacing.md, minHeight: 52 },
  nameAmount: { flex: 1 },
});
