import { type ComponentRef, useEffect, useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { checkEmail } from "../lib/email";
import { normalizeDigits } from "../lib/money";
import { ApiError } from "../api/client";
import { errorKey } from "../api/errors";
import { CODE_VALID_SECONDS, DEV_CODE, requestCode, verifyCode } from "../api/auth";
import { useOpenLegal } from "../ui/useOpenLegal";
import { useLocale } from "../i18n/LocaleProvider";
import { radius, spacing, TOUCH_TARGET } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";
import { AppText, Button, Card, BackButton, Field, LanguageSwitcher, Row, Screen, useDir } from "../ui/primitives";


function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function CodeBoxes({ value, onChange, label }: { value: string; onChange: (code: string) => void; label: string }) {
  const styles = useStyles();
  // React Native types TextInput as a component, so the ref holds its instance type, not TextInput itself.
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 300);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View>
      {/* Digits always read left to right, also in Hebrew and Arabic, so this row is never mirrored. */}
      <View style={styles.boxes} pointerEvents="none">
        {Array.from({ length: 6 }, (_, i) => (
          <View key={i} style={[styles.box, i === value.length ? styles.boxActive : null]}>
            <AppText variant="title" style={styles.boxDigit}>
              {value[i] ?? ""}
            </AppText>
          </View>
        ))}
      </View>
      {/* The real input sits on top of the boxes (almost invisible) so one tap always opens the keyboard. */}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => onChange(normalizeDigits(text).replace(/\D/g, "").slice(0, 6))}
        keyboardType="number-pad"
        maxLength={6}
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        accessibilityLabel={label}
        caretHidden
        selectionColor="transparent"
        style={styles.overlayInput}
      />
    </View>
  );
}

export function SignInScreen({
  onSignedIn,
  expired = false,
}: {
  onSignedIn: (isNewUser: boolean) => void;
  /** The saved session ended by itself, so the person is told why they are here. */
  expired?: boolean;
}) {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  const dir = useDir();
  const openLegal = useOpenLegal();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [step, setStep] = useState<"email" | "code">("email");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(CODE_VALID_SECONDS);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (step !== "code") return;
    const timer = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [step]);

  async function sendCode() {
    const check = checkEmail(email);
    if (!check.ok) {
      setEmailError(
        check.reason === "typo" ? t("auth.emailTypo", { suggestion: check.suggestion }) : t("auth.invalidEmail"),
      );
      return;
    }
    setEmailError(null);
    setBusy(true);
    try {
      await requestCode(email.trim());
      setCode("");
      setCodeError(null);
      setSecondsLeft(CODE_VALID_SECONDS);
      setStep("code");
    } catch (error) {
      setEmailError(t(errorKey(error)));
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(value: string) {
    if (value.length !== 6 || secondsLeft === 0) return;
    setBusy(true);
    try {
      const result = await verifyCode(email.trim(), value);
      onSignedIn(result.isNewUser);
    } catch (error) {
      setCodeError(t(error instanceof ApiError && error.status === 400 ? "auth.invalidCode" : errorKey(error)));
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <LanguageSwitcher />
      <Card style={styles.centered}>
        <View style={styles.logo}>
          <AppText variant="title" color={colors.accent} style={styles.logoGlyph}>
            {"₪"}
          </AppText>
        </View>
        <AppText variant="title" style={styles.centerText}>
          {t("auth.welcomeTitle")}
        </AppText>
        <AppText color={colors.textMuted} style={styles.centerText}>
          {t("auth.welcomeSubtitle")}
        </AppText>
      </Card>

      {expired && step === "email" ? (
        <Card>
          <View accessibilityLiveRegion="polite">
            <AppText>{t("signin.expired")}</AppText>
          </View>
        </Card>
      ) : null}

      {step === "email" ? (
        <Card>
          <Field
            label={t("auth.emailLabel")}
            hint={t("auth.emailHint")}
            error={emailError}
            value={email}
            onChangeText={setEmail}
            placeholder={t("auth.emailPlaceholder")}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
          />
          <Button label={t("auth.sendCode")} onPress={sendCode} disabled={busy} />
          <AppText variant="caption" color={colors.textMuted} style={styles.centerText}>
            {`${t("auth.privacyNotice")} `}
            <AppText
              variant="caption"
              color={colors.accent}
              style={styles.privacyLink}
              onPress={() => openLegal("privacy")}
            >
              {t("auth.privacyNoticeLink")}
            </AppText>
          </AppText>
          {busy ? (
            <AppText variant="caption" color={colors.textMuted} style={styles.centerText}>
              {t("auth.waking")}
            </AppText>
          ) : null}
        </Card>
      ) : (
        <Card>
          <BackButton onPress={() => setStep("email")} />
          <AppText variant="heading">{t("auth.codeTitle")}</AppText>
          <AppText color={colors.textMuted}>{t("auth.codeSubtitle")}</AppText>
          <AppText variant="caption" color={colors.textSubtle}>
            {email.trim()}
          </AppText>
          <CodeBoxes
            label={t("auth.codeTitle")}
            value={code}
            onChange={(next) => {
              setCode(next);
              setCodeError(null);
              if (next.length === 6) void submitCode(next);
            }}
          />
          {codeError ? (
            <AppText variant="caption" color={colors.error}>
              {codeError}
            </AppText>
          ) : null}
          {secondsLeft === 0 ? (
            <AppText variant="caption" color={colors.error}>
              {t("auth.codeExpired")}
            </AppText>
          ) : null}
          <Row style={styles.codeFooter}>
            <AppText variant="label">{t("auth.codeExpires", { time: formatCountdown(secondsLeft) })}</AppText>
            <Pressable
              onPress={sendCode}
              disabled={busy}
              accessibilityRole="button"
              accessibilityState={{ disabled: busy }}
              style={styles.textButton}
            >
              <AppText variant="label" color={colors.accent}>
                {t("auth.resend")}
              </AppText>
            </Pressable>
          </Row>
          <Button
            label={t("auth.verify")}
            onPress={() => void submitCode(code)}
            disabled={busy || code.length !== 6 || secondsLeft === 0}
          />
          <Pressable onPress={() => setStep("email")} accessibilityRole="button" style={styles.textButton}>
            <AppText variant="label" color={colors.accent} style={styles.centerText}>
              {t("auth.changeEmail")}
            </AppText>
          </Pressable>
          {__DEV__ ? (
            <AppText variant="caption" color={colors.textSubtle} style={styles.centerText}>
              {t("auth.devHint", { code: DEV_CODE })}
            </AppText>
          ) : null}
        </Card>
      )}

      <AppText variant="caption" color={colors.textSubtle} style={[styles.centerText, dir.textAlign]}>
        {t("auth.privacyNote")}
      </AppText>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  centered: { alignItems: "center" },
  centerText: { textAlign: "center" },
  privacyLink: { fontWeight: "700", textDecorationLine: "underline" },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  logoGlyph: { textAlign: "center" },
  textButton: { minHeight: TOUCH_TARGET, justifyContent: "center" },
  boxes: { flexDirection: "row", gap: spacing.sm, justifyContent: "space-between" },
  box: {
    flex: 1,
    minHeight: 56,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceLow,
    alignItems: "center",
    justifyContent: "center",
  },
  boxActive: { borderWidth: 2, borderColor: colors.accent },
  boxDigit: { textAlign: "center" },
  overlayInput: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, opacity: 0.02, color: "transparent" },
  codeFooter: { justifyContent: "space-between" },
}));
