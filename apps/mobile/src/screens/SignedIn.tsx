import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { getMe, signOut } from "../api/client";
import { deleteToken } from "../auth/tokenStore";
import { t } from "../i18n";

interface SignedInProps {
  token: string;
  onSignedOut: () => void;
}

export function SignedIn({ token, onSignedOut }: SignedInProps) {
  const [email, setEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const result = await getMe(token);
      if (!active) return;
      if (result.ok) {
        setEmail(result.data.email);
      } else if (result.error === "unauthorized") {
        await deleteToken();
        onSignedOut();
      }
    })();
    return () => {
      active = false;
    };
  }, [token, onSignedOut]);

  async function handleSignOut(): Promise<void> {
    setBusy(true);
    await signOut(token); // a network failure is ignored; the local token is removed anyway
    await deleteToken();
    onSignedOut();
  }

  return (
    <View style={styles.root}>
      <Text style={styles.brand} accessibilityRole="header">
        {t("brand")}
      </Text>
      <Text style={styles.title}>{t("signedIn.title")}</Text>
      <Text style={styles.label}>{t("signedIn.emailLabel")}</Text>
      {email === null ? (
        <ActivityIndicator accessibilityLabel={t("loading")} />
      ) : (
        <Text style={styles.email} selectable>
          {email}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("signedIn.signOut")}
        accessibilityState={{ disabled: busy, busy }}
        disabled={busy}
        onPress={() => void handleSignOut()}
        style={[styles.button, busy && styles.buttonDisabled]}
      >
        <Text style={styles.buttonText}>{t("signedIn.signOut")}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 24, paddingTop: 72, gap: 12, backgroundColor: "#fff" },
  brand: { fontSize: 24, fontWeight: "700", textAlign: "auto" },
  title: { fontSize: 20, fontWeight: "600", textAlign: "auto" },
  label: { fontSize: 14, color: "#333", textAlign: "auto" },
  email: { fontSize: 18, color: "#111", textAlign: "auto", writingDirection: "ltr" },
  button: {
    minHeight: 48,
    minWidth: 44,
    borderRadius: 8,
    backgroundColor: "#1d4ed8",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    marginTop: 16,
  },
  buttonDisabled: { backgroundColor: "#9ca3af" },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
