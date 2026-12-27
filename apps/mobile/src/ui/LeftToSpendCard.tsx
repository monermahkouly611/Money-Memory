import { Pressable, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { formatDate } from "../lib/dates";
import type { Forecast } from "../lib/forecast";
import { formatAgorot, formatRounded } from "../lib/money";
import { useNav } from "../nav/NavProvider";
import { spacing, TOUCH_TARGET } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";
import { BalanceChart } from "./BalanceChart";
import { useCountUp } from "./motion";
import { AppText, Button, Card } from "./primitives";

/** The one number people open the app for: what is left after every bill of the month. Tapping it opens the forecast. */
export function LeftToSpendCard({ forecast }: { forecast: Forecast }) {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  const nav = useNav();
  const shown = useCountUp(forecast.freeAgorot);
  if (forecast.incomeMissing) {
    return (
      <Card style={styles.card}>
        <AppText variant="label" color={colors.textMuted}>
          {t("forecast.left")}
        </AppText>
        <AppText variant="heading">{t("forecast.noIncomeTitle")}</AppText>
        <AppText color={colors.textMuted}>{t("forecast.noIncomeText")}</AppText>
        <Button small label={t("forecast.addIncome")} onPress={() => nav.push({ name: "form", prefill: { kind: "income" } })} />
      </Card>
    );
  }
  const short = forecast.freeAgorot < 0;
  const hint = short
    ? t("forecast.short", { amount: formatAgorot(-forecast.freeAgorot) })
    : t("forecast.perDay", { amount: formatRounded(forecast.perDayAgorot), date: formatDate(forecast.endDate) });
  return (
    <Pressable
      onPress={() => nav.push({ name: "forecast" })}
      accessibilityRole="button"
      accessibilityLabel={`${t("forecast.left")} ${formatAgorot(forecast.freeAgorot)}. ${hint}`}
      accessibilityHint={t("forecast.open")}
    >
      <Card style={styles.card}>
        <View style={styles.head}>
          <AppText variant="label" color={colors.textMuted}>
            {t("forecast.left")}
          </AppText>
          <AppText variant="hero" color={short ? colors.error : colors.text} fit>
            {formatAgorot(shown)}
          </AppText>
          <AppText color={short ? colors.error : colors.textMuted}>{hint}</AppText>
        </View>
        <BalanceChart points={forecast.points} height={72} />
        <View style={styles.more}>
          <AppText variant="label" color={colors.accent}>
            {t("forecast.open")}
          </AppText>
        </View>
      </Card>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { backgroundColor: colors.accentSoft },
  head: { gap: spacing.xs },
  more: { minHeight: TOUCH_TARGET / 2, justifyContent: "center" },
}));
