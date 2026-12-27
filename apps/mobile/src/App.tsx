import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Pressable, View } from "react-native";
import { forgetSession, restoreSession, signOut } from "./api/auth";
import { setSessionExpiredHandler } from "./api/client";
import { LocaleProvider, useLocale } from "./i18n/LocaleProvider";
import { onReminderTap, replaceScheduled } from "./lib/notifications";
import { NavProvider, useNav, type Route, type Tab } from "./nav/NavProvider";
import { AccountScreen } from "./screens/AccountScreen";
import { AssistantScreen } from "./screens/AssistantScreen";
import { BillsDebtsScreen } from "./screens/BillsDebtsScreen";
import { ConsentScreen } from "./screens/ConsentScreen";
import { ContactScreen } from "./screens/ContactScreen";
import { EntryFormScreen } from "./screens/EntryFormScreen";
import { ForecastScreen } from "./screens/ForecastScreen";
import { GoalFormScreen } from "./screens/GoalFormScreen";
import { HistoryScreen } from "./screens/HistoryScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { PlanScreen } from "./screens/PlanScreen";
import { SignInScreen } from "./screens/SignInScreen";
import { SmsScreen } from "./screens/SmsScreen";
import { SubscriptionsScreen } from "./screens/SubscriptionsScreen";
import { EntriesProvider } from "./state/EntriesProvider";
import { PlanProvider } from "./state/PlanProvider";
import { RemindersProvider } from "./state/RemindersProvider";
import { SessionContext } from "./state/SessionContext";
import { radius, spacing, TOUCH_TARGET } from "./theme";
import { makeStyles, ThemeProvider, useColors, useTheme } from "./state/ThemeProvider";
import { Icon, type IconName } from "./ui/Icon";
import { AppText, LoadingState, Notice, Screen, useDir } from "./ui/primitives";

type Stage = "opening" | "signin" | "consent" | "main";

const TABS: readonly { key: Tab; glyph: IconName }[] = [
  { key: "home", glyph: "home" },
  { key: "history", glyph: "history" },
  { key: "plan", glyph: "plan" },
  { key: "assistant", glyph: "chat" },
];

function TabButton({ tab, glyph }: { tab: Tab; glyph: IconName }) {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  const nav = useNav();
  const active = nav.tab === tab;
  const { reduceMotion } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!active || reduceMotion) return;
    scale.setValue(0.8);
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 16, bounciness: 14 }).start();
  }, [active, reduceMotion, scale]);
  return (
    <Pressable
      style={styles.tab}
      onPress={() => nav.setTab(tab)}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={t(`tab.${tab}`)}
    >
      <Animated.View style={[styles.glyph, active ? styles.glyphActive : null, { transform: [{ scale }] }]}>
        <Icon name={glyph} color={active ? colors.accent : colors.textSubtle} />
      </Animated.View>
      <AppText variant="caption" color={active ? colors.accent : colors.textSubtle} style={styles.tabLabel} fit>
        {t(`tab.${tab}`)}
      </AppText>
    </Pressable>
  );
}

function RouteView({ route }: { route: Route }) {
  const nav = useNav();
  switch (route.name) {
    case "form":
      return (
        <EntryFormScreen
          editing={route.editing}
          prefill={route.prefill}
          onClose={(result) => {
            nav.pop();
            if (result) nav.flash(result === "saved" ? "form.saved" : "form.deleted");
          }}
        />
      );
    case "billsDebts":
      return <BillsDebtsScreen initialTab={route.tab} />;
    case "subscriptions":
      return <SubscriptionsScreen />;
    case "forecast":
      return <ForecastScreen />;
    case "account":
      return <AccountScreen />;
    case "contact":
      return <ContactScreen />;
    case "sms":
      return <SmsScreen />;
    case "goal":
      return <GoalFormScreen editingId={route.editing} />;
  }
}

function Main() {
  const colors = useColors();
  const styles = useStyles();
  const { t } = useLocale();
  const dir = useDir();
  const nav = useNav();
  const { push } = nav;
  // Tapping a reminder opens the list of bills.
  useEffect(() => onReminderTap(() => push({ name: "billsDebts" })), [push]);
  // Measured, because large text makes the bar taller and the message must stay above it.
  const [tabBarHeight, setTabBarHeight] = useState(0);
  const tabScreen =
    nav.tab === "home" ? <HomeScreen /> : nav.tab === "history" ? <HistoryScreen /> : nav.tab === "plan" ? <PlanScreen /> : <AssistantScreen />;
  const [home, history, plan, assistant] = TABS;

  return (
    <View style={styles.main}>
      {nav.route ? <RouteView route={nav.route} /> : tabScreen}
      {nav.route ? null : (
        <View style={[dir.row, styles.tabBar]} onLayout={(e) => setTabBarHeight(e.nativeEvent.layout.height)}>
          {home ? <TabButton tab={home.key} glyph={home.glyph} /> : null}
          {history ? <TabButton tab={history.key} glyph={history.glyph} /> : null}
          <Pressable
            style={styles.addButton}
            onPress={() => nav.push({ name: "form" })}
            accessibilityRole="button"
            accessibilityLabel={t("tab.add")}
          >
            <Icon name="plus" color={colors.onPrimary} size={28} />
          </Pressable>
          {plan ? <TabButton tab={plan.key} glyph={plan.glyph} /> : null}
          {assistant ? <TabButton tab={assistant.key} glyph={assistant.glyph} /> : null}
        </View>
      )}
      {nav.notice ? (
        <Notice
          text={t(nav.notice, nav.noticeParams)}
          actionLabel={nav.undo ? t("common.undo") : undefined}
          onAction={nav.undo ?? undefined}
          bottom={nav.route ? spacing.xl : spacing.xl + tabBarHeight + spacing.sm}
        />
      ) : null}
    </View>
  );
}

/** After signing out the phone must not keep showing the last person's bills. */
function clearReminders() {
  replaceScheduled([], "").catch(() => undefined);
}

function Root() {
  const [stage, setStage] = useState<Stage>("opening");
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    let alive = true;
    void restoreSession().then((found) => {
      if (alive) setStage(found ? "main" : "signin");
    });
    setSessionExpiredHandler(() => {
      // The session may have been ended from another device: its reminders must not stay on this phone.
      clearReminders();
      forgetSession();
      setExpired(true);
      setStage("signin");
    });
    return () => {
      alive = false;
      setSessionExpiredHandler(null);
    };
  }, []);

  const session = useMemo(
    () => ({
      signOut: () => {
        clearReminders();
        signOut();
        setStage("signin");
      },
      endSession: () => {
        clearReminders();
        forgetSession();
        setStage("signin");
      },
    }),
    [],
  );
  if (stage === "opening") {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }
  if (stage === "signin") {
    return (
      <SignInScreen
        expired={expired}
        onSignedIn={(isNewUser) => {
          setExpired(false);
          setStage(isNewUser ? "consent" : "main");
        }}
      />
    );
  }
  if (stage === "consent") {
    return <ConsentScreen onAccepted={() => setStage("main")} onBack={() => setStage("signin")} />;
  }
  return (
    <SessionContext.Provider value={session}>
      <EntriesProvider>
        <PlanProvider>
          <RemindersProvider>
            <NavProvider>
              <Main />
            </NavProvider>
          </RemindersProvider>
        </PlanProvider>
      </EntriesProvider>
    </SessionContext.Provider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <Root />
      </LocaleProvider>
    </ThemeProvider>
  );
}

const useStyles = makeStyles((colors) => ({
  main: { flex: 1, backgroundColor: colors.bg },
  tabBar: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.xl,
    minHeight: 68,
    paddingHorizontal: spacing.sm,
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
  tab: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 68, minWidth: TOUCH_TARGET, paddingVertical: spacing.xs },
  glyph: { width: 52, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  glyphActive: { backgroundColor: colors.accentSoft },
  tabLabel: { alignSelf: "stretch", textAlign: "center" },
  addButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
}));
