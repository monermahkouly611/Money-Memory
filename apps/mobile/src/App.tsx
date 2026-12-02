import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { LocaleProvider, useLocale } from "./i18n/LocaleProvider";
import type { EditTarget } from "./lib/types";
import { ConsentScreen } from "./screens/ConsentScreen";
import { EntriesScreen } from "./screens/EntriesScreen";
import { EntryFormScreen } from "./screens/EntryFormScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { SignInScreen } from "./screens/SignInScreen";
import { EntriesProvider } from "./state/EntriesProvider";
import { colors, radius, spacing } from "./theme";
import { AppText, Notice, useDir } from "./ui/primitives";

type Stage = "signin" | "consent" | "main";
type Tab = "home" | "entries";
type FormState = { open: false } | { open: true; editing?: EditTarget };

function Main() {
  const { t } = useLocale();
  const dir = useDir();
  const [tab, setTab] = useState<Tab>("home");
  const [form, setForm] = useState<FormState>({ open: false });
  const [notice, setNotice] = useState<"saved" | "deleted" | null>(null);

  // A short confirmation after saving or deleting; it goes away by itself.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  if (form.open) {
    return (
      <EntryFormScreen
        editing={form.editing}
        onClose={(result) => {
          setForm({ open: false });
          setNotice(result ?? null);
        }}
      />
    );
  }

  return (
    <View style={styles.main}>
      {tab === "home" ? (
        <HomeScreen />
      ) : (
        <EntriesScreen onEdit={(target) => setForm({ open: true, editing: target })} onBack={() => setTab("home")} />
      )}
      <View style={[dir.row, styles.tabBar]}>
        <Pressable style={styles.tab} onPress={() => setTab("home")} accessibilityRole="button">
          <AppText variant="label" color={tab === "home" ? colors.primary : colors.textSubtle} style={styles.tabLabel}>
            {t("tab.home")}
          </AppText>
        </Pressable>
        <Pressable
          style={styles.addButton}
          onPress={() => setForm({ open: true })}
          accessibilityRole="button"
          accessibilityLabel={t("tab.add")}
        >
          <AppText variant="title" color={colors.onPrimary} style={styles.tabLabel}>
            +
          </AppText>
        </Pressable>
        <Pressable style={styles.tab} onPress={() => setTab("entries")} accessibilityRole="button">
          <AppText variant="label" color={tab === "entries" ? colors.primary : colors.textSubtle} style={styles.tabLabel}>
            {t("tab.entries")}
          </AppText>
        </Pressable>
      </View>
      {notice ? <Notice text={t(`form.${notice}`)} /> : null}
    </View>
  );
}

function Root() {
  const [stage, setStage] = useState<Stage>("signin");
  if (stage === "signin") {
    return <SignInScreen onSignedIn={(isNewUser) => setStage(isNewUser ? "consent" : "main")} />;
  }
  if (stage === "consent") {
    return <ConsentScreen onAccepted={() => setStage("main")} onBack={() => setStage("signin")} />;
  }
  return (
    <EntriesProvider>
      <Main />
    </EntriesProvider>
  );
}

export default function App() {
  return (
    <LocaleProvider>
      <Root />
    </LocaleProvider>
  );
}

const styles = StyleSheet.create({
  main: { flex: 1, backgroundColor: colors.bg },
  tabBar: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.xl,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "space-around",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", height: 64 },
  tabLabel: { textAlign: "center" },
  addButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
});
