import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { requestCode, verifyCode, type ClientError } from "../api/client";
import { saveToken } from "../auth/tokenStore";
import { Checkbox } from "../components/Checkbox";
import { API_URL } from "../config";
import { currentLocale, errorKeys, t } from "../i18n";

type Step = "email" | "code";

interface SignInProps {
  onSignedIn: () => void;
}

export function SignIn({ onSignedIn }: SignInProps) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [needsSignup, setNeedsSignup] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ClientError | null>(null);
  const [info, setInfo] = useState<"resent" | null>(null);

  function resetSignup(): void {
    setNeedsSignup(false);
    setAgeConfirmed(false);
    setTermsAccepted(false);
  }

  function onEmailChange(value: string): void {
    setEmail(value);
    resetSignup();
  }

  function goBack(): void {
    setStep("email");
    setCode("");
    setError(null);
    setInfo(null);
    resetSignup();
  }

  function backToNewCode(failure: ClientError): void {
    setError(failure);
    setInfo(null);
    setCode("");
    resetSignup();
  }

  async function sendCode(isResend: boolean): Promise<void> {
    setLoading(true);
    setError(null);
    setInfo(null);
    const result = await requestCode(email);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCode("");
    resetSignup();
    setStep("code");
    if (isResend) setInfo("resent");
  }

  async function submitCode(): Promise<void> {
    setLoading(true);
    setError(null);
    const signup = needsSignup
      ? { ageConfirmed: true as const, acceptTerms: true as const, locale: currentLocale }
      : undefined;
    const result = await verifyCode(email, code, signup);
    if (result.ok) {
      await saveToken(result.data.token);
      setLoading(false);
      onSignedIn();
      return;
    }
    setLoading(false);
    if (result.error === "signup_required") {
      setNeedsSignup(true);
      setAgeConfirmed(false);
      setTermsAccepted(false);
      return;
    }
    if (result.error === "code_blocked" || result.error === "code_expired") {
      backToNewCode(result.error);
      return;
    }
    setError(result.error);
  }

  function openTerms(): void {
    // Failure to open is ignored: the link may be "not found" while only test users exist (D39).
    Linking.openURL(`${API_URL}/legal`).catch(() => undefined);
  }

  const canContinue = ageConfirmed && termsAccepted && !loading;
  const canVerify = code.length === 6 && !loading;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand} accessibilityRole="header">
          {t("brand")}
        </Text>
        <Text style={styles.title} accessibilityRole="header">
          {t("signIn.title")}
        </Text>
        <Text style={styles.text}>{t("signIn.subtitle")}</Text>

        {step === "email" ? (
          <View style={styles.section}>
            <Text style={styles.label}>{t("email.label")}</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={onEmailChange}
              placeholder={t("email.placeholder")}
              accessibilityLabel={t("email.label")}
              accessibilityHint={t("email.hint")}
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
            />
            <PrimaryButton
              label={t("email.send")}
              onPress={() => void sendCode(false)}
              disabled={email.trim() === "" || loading}
              loading={loading}
            />
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.label}>{t("code.label")}</Text>
            <TextInput
              style={styles.input}
              value={code}
              onChangeText={(value) => setCode(value.replace(/\D/g, ""))}
              accessibilityLabel={t("code.label")}
              accessibilityHint={t("code.hint")}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              maxLength={6}
              editable={!loading}
            />
            <Text style={styles.hint}>{t("code.wait")}</Text>

            {needsSignup ? (
              <View style={styles.signup}>
                <Text style={styles.text}>{t("signup.intro")}</Text>
                <Checkbox
                  checked={ageConfirmed}
                  onChange={setAgeConfirmed}
                  accessibilityLabel={t("signup.ageA11y")}
                  disabled={loading}
                >
                  {t("signup.age")}
                </Checkbox>
                <Checkbox
                  checked={termsAccepted}
                  onChange={setTermsAccepted}
                  accessibilityLabel={t("signup.termsA11y")}
                  disabled={loading}
                >
                  {t("signup.termsPrefix")}
                  <Text
                    style={styles.link}
                    accessibilityRole="link"
                    accessibilityLabel={t("signup.termsLinkA11y")}
                    onPress={openTerms}
                  >
                    {t("signup.termsLink")}
                  </Text>
                </Checkbox>
              </View>
            ) : null}

            <PrimaryButton
              label={needsSignup ? t("signup.continue") : t("code.verify")}
              onPress={() => void submitCode()}
              disabled={needsSignup ? !canContinue || code.length !== 6 : !canVerify}
              loading={loading}
            />
            <SecondaryButton
              label={t("code.resend")}
              onPress={() => void sendCode(true)}
              disabled={loading}
            />
            <SecondaryButton label={t("common.back")} onPress={goBack} disabled={loading} />
          </View>
        )}

        {info === "resent" ? <Text style={styles.hint}>{t("code.resent")}</Text> : null}
        {error !== null ? (
          <Text style={styles.error} accessibilityRole="alert">
            {t(errorKeys[error])}
          </Text>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}

function PrimaryButton({ label, onPress, disabled, loading }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled === true, busy: loading === true }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled === true && styles.buttonDisabled]}
    >
      {loading === true ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={styles.buttonText}>{label}</Text>
      )}
    </Pressable>
  );
}

function SecondaryButton({ label, onPress, disabled }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled === true }}
      disabled={disabled}
      onPress={onPress}
      style={styles.secondary}
    >
      <Text style={[styles.secondaryText, disabled === true && styles.textDisabled]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#fff" },
  content: { padding: 24, paddingTop: 72, gap: 12 },
  brand: { fontSize: 24, fontWeight: "700", textAlign: "auto" },
  title: { fontSize: 20, fontWeight: "600", textAlign: "auto" },
  text: { fontSize: 16, color: "#111", textAlign: "auto" },
  section: { gap: 12, marginTop: 8 },
  signup: { gap: 4 },
  label: { fontSize: 14, color: "#333", textAlign: "auto" },
  hint: { fontSize: 14, color: "#555", textAlign: "auto" },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: "#888",
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 18,
    textAlign: "auto",
  },
  link: { color: "#1d4ed8", textDecorationLine: "underline" },
  button: {
    minHeight: 48,
    minWidth: 44,
    borderRadius: 8,
    backgroundColor: "#1d4ed8",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  buttonDisabled: { backgroundColor: "#9ca3af" },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  secondary: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  secondaryText: { color: "#1d4ed8", fontSize: 16 },
  textDisabled: { color: "#9ca3af" },
  error: { color: "#b91c1c", fontSize: 16, textAlign: "auto" },
});
