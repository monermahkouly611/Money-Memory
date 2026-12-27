import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { formatDate } from "../lib/dates";
import { formatAgorot } from "../lib/money";
import { askPermission, getPermission, replaceScheduled, type Permission } from "../lib/notifications";
import { DEFAULT_PREFS, parsePrefs, planReminders, type Reminder, type ReminderPrefs } from "../lib/reminders";
import { readSetting, writeSetting } from "../lib/storage";
import { useEntries } from "./EntriesProvider";

interface RemindersState {
  /** False until the saved settings were read. */
  ready: boolean;
  prefs: ReminderPrefs;
  permission: Permission;
  /** Changes settings. Turning reminders on asks for the phone's permission. False when the phone refused. */
  update: (change: Partial<ReminderPrefs>) => Promise<boolean>;
}

const RemindersContext = createContext<RemindersState | null>(null);

/** Keeps the phone's scheduled reminders equal to the open bills: after every change and every time the app opens. */
export function RemindersProvider({ children }: { children: ReactNode }) {
  const { t } = useLocale();
  const { obligations, loading, loadError } = useEntries();
  const [ready, setReady] = useState(false);
  const [prefs, setPrefs] = useState<ReminderPrefs>(DEFAULT_PREFS);
  const [permission, setPermission] = useState<Permission>("undetermined");
  /** Goes up when the app comes back to the front, to move the 60-reminder window forward. */
  const [opened, setOpened] = useState(0);

  useEffect(() => {
    let alive = true;
    void Promise.all([readSetting("mm.reminders"), getPermission()]).then(([saved, status]) => {
      if (!alive) return;
      setPrefs(parsePrefs(saved));
      setPermission(status);
      setReady(true);
    });
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      setOpened((n) => n + 1);
      void getPermission().then((status) => alive && setPermission(status));
    });
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    // Without a loaded list the old reminders stay: removing them because of a lost connection would hide a due bill.
    if (!ready || loading || loadError || permission !== "granted") return;
    const text = (r: Reminder) => {
      const receivable = r.item.kind === "owed_to_me";
      const amount = formatAgorot(r.item.amountAgorot);
      const title = r.when === "today" ? t("reminder.today") : t("reminder.soon", { date: formatDate(r.item.dueDate) });
      const body = !prefs.showDetails
        ? t("reminder.private")
        : receivable
          ? t("reminder.owed", { name: r.item.name, amount })
          : t("reminder.pay", { name: r.item.name, amount });
      return { id: r.id, at: r.at, title, body };
    };
    replaceScheduled(planReminders(obligations, prefs, new Date()).map(text), t("account.reminders")).catch(() => undefined);
  }, [ready, loading, loadError, permission, obligations, prefs, opened, t]);

  const update = useCallback(
    async (change: Partial<ReminderPrefs>) => {
      if (change.enabled) {
        const status = await askPermission(t("account.reminders"));
        setPermission(status);
        if (status !== "granted") return false;
      }
      const next = { ...prefs, ...change };
      setPrefs(next);
      await writeSetting("mm.reminders", JSON.stringify(next));
      return true;
    },
    [prefs, t],
  );

  const value = useMemo<RemindersState>(() => ({ ready, prefs, permission, update }), [ready, prefs, permission, update]);
  return <RemindersContext.Provider value={value}>{children}</RemindersContext.Provider>;
}

export function useReminders(): RemindersState {
  const value = useContext(RemindersContext);
  if (!value) throw new Error("useReminders must be used inside RemindersProvider");
  return value;
}
