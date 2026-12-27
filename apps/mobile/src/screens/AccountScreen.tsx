import { useEffect, useState } from "react";
import { Alert, Share, StyleSheet, View } from "react-native";
import { accountApi } from "../api/client";
import { signOutAllErrorKey } from "../api/errors";
import { useLocale } from "../i18n/LocaleProvider";
import { buildExport } from "../lib/export";
import { useNav } from "../nav/NavProvider";
import { useEntries } from "../state/EntriesProvider";
import { usePlan } from "../state/PlanProvider";
import { useSession } from "../state/SessionContext";
import { spacing } from "../theme";
import { useColors } from "../state/ThemeProvider";
import { useOpenLegal } from "../ui/useOpenLegal";
import { AppearanceSettings } from "../ui/AppearanceSettings";
import { ReminderSettings } from "../ui/ReminderSettings";
import { Header, SectionTitle } from "../ui/kit";
import { AppText, Button, Card, LanguageSwitcher } from "../ui/primitives";
import { Screen } from "../ui/primitives";

const APP_VERSION = "1.0";

export function AccountScreen() {
  const colors = useColors();
  const { t } = useLocale();
  const nav = useNav();
  const session = useSession();
  const { obligations, transactions } = useEntries();
  const { budgets, goals } = usePlan();
  const openLegal = useOpenLegal();
  const [email, setEmail] = useState<string | null>(null);
  const [emailFailed, setEmailFailed] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);

  useEffect(() => {
    let alive = true;
    accountApi
      .me()
      .then((me) => alive && setEmail(me.email))
      .catch(() => alive && setEmailFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  async function exportData() {
    const message = buildExport({ email: email ?? "", obligations, transactions, budgets, goals, now: new Date() });
    try {
      await Share.share({ message, title: t("account.exportTitle") });
    } catch {
      // The person closed the share sheet.
    }
  }

  async function signOutAll() {
    setSigningOutAll(true);
    try {
      await accountApi.signOutAll();
      session.endSession();
    } catch (error) {
      setSigningOutAll(false);
      const key = signOutAllErrorKey(error);
      if (key) Alert.alert(t(key, { button: t("account.signOut") }));
    }
  }

  function confirmSignOutAll() {
    Alert.alert(t("account.signOutAllTitle"), t("account.signOutAllText"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("account.signOutAllButton"), style: "destructive", onPress: () => void signOutAll() },
    ]);
  }

  function confirmDelete() {
    Alert.alert(t("account.deleteConfirmTitle"), t("account.deleteConfirmText"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("account.deleteConfirmButton"),
        style: "destructive",
        onPress: async () => {
          try {
            await accountApi.deleteAccount();
            session.endSession();
          } catch {
            Alert.alert(t("error.generic"));
          }
        },
      },
    ]);
  }

  return (
    <Screen>
      <Header title={t("account.title")} onBack={() => nav.pop()} />

      <Card>
        <AppText variant="label" color={colors.textMuted}>
          {t("account.email")}
        </AppText>
        <AppText variant="heading">{email ?? (emailFailed ? "—" : t("common.loading"))}</AppText>
      </Card>

      <Card>
        <AppText variant="heading">{t("account.language")}</AppText>
        <LanguageSwitcher />
      </Card>

      <AppearanceSettings />
      <ReminderSettings />

      <Card>
        <AppText variant="heading">{t("account.contact")}</AppText>
        <AppText color={colors.textMuted}>{t("account.contactText")}</AppText>
        <Button variant="secondary" label={t("account.contactButton")} onPress={() => nav.push({ name: "contact" })} />
      </Card>

      <SectionTitle title={t("account.privacy")} />
      <Card>
        <AppText color={colors.textMuted}>{t("account.privacyText")}</AppText>
        <Button variant="secondary" label={t("account.export")} onPress={() => void exportData()} />
        <Button variant="secondary" label={t("account.privacyPolicy")} onPress={() => openLegal("privacy")} />
        <Button variant="secondary" label={t("account.terms")} onPress={() => openLegal("terms")} />
        <Button variant="secondary" label={t("account.accessibility")} onPress={() => openLegal("accessibility")} />
      </Card>

      <View style={styles.signOut}>
        <Button variant="secondary" label={t("account.signOut")} onPress={() => session.signOut()} />
        <Button variant="secondary" label={t("account.signOutAll")} disabled={signingOutAll} onPress={confirmSignOutAll} />
      </View>
      <Button variant="danger" label={t("account.delete")} onPress={confirmDelete} />
      <AppText variant="caption" color={colors.textSubtle}>
        {t("account.version", { version: APP_VERSION })}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  signOut: { gap: spacing.sm },
});
