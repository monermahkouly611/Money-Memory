import { Linking, StyleSheet, Switch, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import type { ReminderPrefs } from "../lib/reminders";
import { useReminders } from "../state/RemindersProvider";
import { spacing, TOUCH_TARGET } from "../theme";
import { useColors } from "../state/ThemeProvider";
import { AppText, Button, Card, Row } from "./primitives";

function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (next: boolean) => void }) {
  const colors = useColors();
  return (
    <Row style={styles.toggle}>
      <View style={styles.grow}>
        <AppText>{label}</AppText>
        {hint ? (
          <AppText variant="caption" color={colors.textMuted}>
            {hint}
          </AppText>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        accessibilityHint={hint}
        trackColor={{ true: colors.accent, false: colors.outline }}
        thumbColor={colors.surface}
      />
    </Row>
  );
}

/** Reminder settings on the Account screen. */
export function ReminderSettings() {
  const colors = useColors();
  const { t } = useLocale();
  const { ready, prefs, permission, update } = useReminders();
  if (!ready) return null;
  const on = prefs.enabled && permission === "granted";
  const set = (key: keyof ReminderPrefs) => (next: boolean) => void update({ [key]: next });
  return (
    <Card>
      <AppText variant="heading">{t("account.reminders")}</AppText>
      <Toggle label={t("reminder.on")} hint={t("account.remindersText")} value={on} onChange={set("enabled")} />
      {permission === "denied" ? (
        <View style={styles.blocked}>
          <AppText color={colors.error}>{t("reminder.blocked")}</AppText>
          <Button small variant="secondary" label={t("reminder.openSettings")} onPress={() => void Linking.openSettings()} />
        </View>
      ) : null}
      {on ? (
        <>
          <Toggle label={t("reminder.bills")} value={prefs.bills} onChange={set("bills")} />
          <Toggle label={t("home.subscriptions")} value={prefs.subscriptions} onChange={set("subscriptions")} />
          <Toggle label={t("reminder.debts")} value={prefs.debts} onChange={set("debts")} />
          <Toggle label={t("reminder.details")} hint={t("reminder.detailsHint")} value={prefs.showDetails} onChange={set("showDetails")} />
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  toggle: { minHeight: TOUCH_TARGET, justifyContent: "space-between", gap: spacing.md },
  grow: { flex: 1 },
  blocked: { gap: spacing.sm },
});
