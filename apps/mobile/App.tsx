import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, I18nManager, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { getMe } from "./src/api/client";
import { deleteToken, loadToken } from "./src/auth/tokenStore";
import { currentLocale, isRtl, t } from "./src/i18n";
import { SignIn } from "./src/screens/SignIn";
import { SignedIn } from "./src/screens/SignedIn";

// RTL must be configured before the first render. On the very first launch after a
// direction change the native layer needs one app restart to apply it.
I18nManager.allowRTL(true);
I18nManager.forceRTL(isRtl(currentLocale));

type AuthState =
  | { kind: "loading" }
  | { kind: "signedOut" }
  | { kind: "signedIn"; token: string };

export default function App() {
  const [auth, setAuth] = useState<AuthState>({ kind: "loading" });

  const checkSession = useCallback(async (): Promise<void> => {
    const token = await loadToken();
    if (token === null) {
      setAuth({ kind: "signedOut" });
      return;
    }
    const result = await getMe(token);
    if (result.ok) {
      setAuth({ kind: "signedIn", token });
      return;
    }
    // Only a rejected token is deleted; a network failure keeps it for the next start.
    if (result.error === "unauthorized") await deleteToken();
    setAuth({ kind: "signedOut" });
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  const handleSignedOut = useCallback((): void => {
    setAuth({ kind: "signedOut" });
  }, []);

  let content;
  if (auth.kind === "loading") {
    content = (
      <View style={styles.center}>
        <ActivityIndicator accessibilityLabel={t("loading")} />
        <Text style={styles.loading}>{t("loading")}</Text>
      </View>
    );
  } else if (auth.kind === "signedIn") {
    content = <SignedIn token={auth.token} onSignedOut={handleSignedOut} />;
  } else {
    content = <SignIn onSignedIn={() => void checkSession()} />;
  }

  return (
    <View style={styles.root}>
      {content}
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#fff" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  loading: { fontSize: 16, color: "#333" },
});
