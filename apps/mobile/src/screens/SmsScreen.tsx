import { useState } from "react";
import { TextInput } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { todayISO } from "../lib/dates";
import { parseSms } from "../lib/sms";
import { useNav } from "../nav/NavProvider";
import { radius, spacing } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";
import { Header } from "../ui/kit";
import { AppText, Button, Card, Screen, useDir } from "../ui/primitives";

/** Paste a bank message; the amount, place and date are read on the phone and put into the entry form. */
export function SmsScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  const dir = useDir();
  const nav = useNav();
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);

  function read() {
    const parsed = parseSms(text, todayISO());
    if (!parsed) {
      setFailed(true);
      return;
    }
    nav.pop();
    nav.push({
      name: "form",
      prefill: {
        kind: parsed.type,
        name: parsed.merchant,
        amountAgorot: parsed.amountAgorot,
        date: parsed.date,
        category: parsed.category,
      },
    });
  }

  return (
    <Screen>
      <Header title={t("sms.title")} subtitle={t("sms.subtitle")} onBack={() => nav.pop()} />
      <Card>
        <AppText color={colors.textMuted}>{t("sms.help")}</AppText>
        <TextInput
          value={text}
          onChangeText={(value) => {
            setText(value);
            setFailed(false);
          }}
          multiline
          placeholder={t("sms.placeholder")}
          placeholderTextColor={colors.textSubtle}
          accessibilityLabel={t("sms.title")}
          style={[styles.input, dir.textAlign]}
        />
        {failed ? (
          <AppText variant="caption" color={colors.error}>
            {t("sms.failed")}
          </AppText>
        ) : null}
        <AppText variant="caption" color={colors.textSubtle}>
          {t("sms.privacy")}
        </AppText>
      </Card>
      <Button label={t("sms.read")} onPress={read} disabled={text.trim().length === 0} />
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  input: {
    minHeight: 140,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceLow,
    padding: spacing.md,
    fontSize: 16,
    color: colors.text,
    textAlignVertical: "top",
  },
}));
