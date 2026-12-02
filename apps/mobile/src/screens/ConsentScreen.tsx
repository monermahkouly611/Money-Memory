import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { recordConsent } from "../api/auth";
import { errorKey } from "../api/errors";
import { useLocale } from "../i18n/LocaleProvider";
import { colors } from "../theme";
import { useOpenLegal } from "../ui/useOpenLegal";
import { AppText, BackButton, Button, Card, Checkbox, Screen, useDir } from "../ui/primitives";

/** Both boxes start unticked (CLAUDE.md "Never pre-tick any consent checkbox"). */
export function ConsentScreen({ onAccepted, onBack }: { onAccepted: () => void; onBack: () => void }) {
  const { t, locale } = useLocale();
  const dir = useDir();
  const [adult, setAdult] = useState(false);
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);

  const openLegal = useOpenLegal();

  async function accept() {
    if (!adult || !terms) return;
    setBusy(true);
    try {
      await recordConsent(locale);
      onAccepted();
    } catch (error) {
      Alert.alert(t("app.name"), t(errorKey(error)), [{ text: t("common.ok") }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <BackButton onPress={onBack} />
      <View style={styles.header}>
        <AppText variant="title" style={styles.center}>
          {t("consent.title")}
        </AppText>
        <AppText color={colors.textMuted} style={styles.center}>
          {t("consent.subtitle")}
        </AppText>
      </View>
      <Card style={styles.gap}>
        <Checkbox checked={adult} onToggle={() => setAdult((v) => !v)}>
          <AppText>{t("consent.age")}</AppText>
        </Checkbox>
        <Checkbox checked={terms} onToggle={() => setTerms((v) => !v)}>
          <AppText style={dir.textAlign}>
            {`${t("consent.accept")} `}
            <AppText color={colors.primary} style={styles.link} onPress={() => openLegal("terms")}>
              {t("consent.termsLink")}
            </AppText>
            {` ${t("consent.and")}`}
            <AppText color={colors.primary} style={styles.link} onPress={() => openLegal("privacy")}>
              {t("consent.privacyLink")}
            </AppText>
          </AppText>
        </Checkbox>
      </Card>
      <Button label={t("common.continue")} onPress={accept} disabled={!adult || !terms || busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 8, paddingTop: 24 },
  center: { textAlign: "center" },
  gap: { gap: 24 },
  link: { fontWeight: "700", textDecorationLine: "underline" },
});
