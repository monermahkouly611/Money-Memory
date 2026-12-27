import { CONTACT_MESSAGE_MAX, CONTACT_MESSAGE_MIN } from "@money-memory/shared";
import { useState } from "react";
import { TextInput, View } from "react-native";
import { ApiError, contactApi } from "../api/client";
import { errorKey } from "../api/errors";
import { useLocale } from "../i18n/LocaleProvider";
import { useNav } from "../nav/NavProvider";
import { radius, spacing } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";
import { Header } from "../ui/kit";
import { AppText, Button, Card, Screen, useDir } from "../ui/primitives";

type Status = "idle" | "sending" | "sent";

/** Write to the app's owner. The reply comes to the account's email. The message is not stored by the app. */
export function ContactScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  const dir = useDir();
  const nav = useNav();
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  const length = message.trim().length;
  const canSend = status === "idle" && length >= CONTACT_MESSAGE_MIN && length <= CONTACT_MESSAGE_MAX;

  async function send() {
    setStatus("sending");
    setError(null);
    try {
      await contactApi.send(message);
      setStatus("sent");
    } catch (failure) {
      setStatus("idle");
      if (failure instanceof ApiError && failure.status === 503) setError(t("contact.unavailable"));
      else setError(t(errorKey(failure)));
    }
  }

  if (status === "sent") {
    return (
      <Screen>
        <Header title={t("contact.title")} onBack={() => nav.pop()} />
        <Card>
          <View accessibilityLiveRegion="polite">
            <AppText variant="heading">{t("contact.sentTitle")}</AppText>
          </View>
          <AppText color={colors.textMuted}>{t("contact.sentText")}</AppText>
        </Card>
        <Button label={t("common.back")} onPress={() => nav.pop()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Header title={t("contact.title")} subtitle={t("contact.subtitle")} onBack={() => nav.pop()} />
      <Card>
        <TextInput
          value={message}
          onChangeText={(value) => {
            setMessage(value);
            setError(null);
          }}
          multiline
          maxLength={CONTACT_MESSAGE_MAX}
          placeholder={t("contact.placeholder")}
          placeholderTextColor={colors.textSubtle}
          accessibilityLabel={t("contact.messageLabel")}
          accessibilityHint={t("contact.hint", { min: CONTACT_MESSAGE_MIN })}
          style={[styles.input, dir.textAlign]}
        />
        <AppText variant="caption" color={colors.textSubtle}>
          {t("contact.hint", { min: CONTACT_MESSAGE_MIN })}
        </AppText>
        {error ? (
          <View accessibilityLiveRegion="polite">
            <AppText variant="caption" color={colors.error}>
              {error}
            </AppText>
          </View>
        ) : null}
        <AppText variant="caption" color={colors.textSubtle}>
          {t("contact.privacy")}
        </AppText>
      </Card>
      <Button
        label={status === "sending" ? t("contact.sending") : t("contact.send")}
        onPress={() => void send()}
        disabled={!canSend}
      />
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  input: {
    minHeight: 160,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceLow,
    padding: spacing.md,
    fontSize: 16,
    color: colors.text,
    textAlignVertical: "top",
  },
}));
