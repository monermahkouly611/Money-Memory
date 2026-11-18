// Throwaway task 0 spike. Not part of the product. Hard-coded English text is fine here.
import { useCallback, useEffect, useState } from "react";
import { Platform, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const CHANNEL_ID = "spike";
const ONCE_COUNT = 70; // one-off date triggers spread over two weeks
const DAILY_COUNT = 5; // repeating every day
const WEEKLY_COUNT = 5; // repeating every week
const SPREAD_DAYS = 14;
const LIMIT_TEST_MAX = 600;

type Kind = "once" | "daily" | "weekly" | "limit";
type PlanData = { kind: Kind; n: number; plannedAt: number | null };

const SCHEDULE = Notifications.SchedulableTriggerInputTypes;

function stamp(ms: number): string {
  const d = new Date(ms);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function toMs(date: number): number {
  return date < 1e12 ? date * 1000 : date;
}

async function ensureReady(): Promise<string> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Spike reminders",
      importance: Notifications.AndroidImportance.MAX,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return "granted";
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted ? "granted" : "DENIED";
}

async function scheduleOne(id: string, data: PlanData, trigger: Notifications.NotificationTriggerInput): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title: `Spike ${data.kind} #${data.n}`, body: id, data },
    trigger,
  });
}

async function scheduleEighty(): Promise<string[]> {
  const out: string[] = [];
  const start = Date.now() + 2 * 60 * 1000;
  const step = (SPREAD_DAYS * 24 * 60 * 60 * 1000) / ONCE_COUNT;
  for (let n = 0; n < ONCE_COUNT; n++) {
    const at = start + n * step;
    await scheduleOne(`once-${n}`, { kind: "once", n, plannedAt: at }, {
      type: SCHEDULE.DATE,
      date: new Date(at),
      channelId: CHANNEL_ID,
    });
  }
  const base = new Date(Date.now() + 3 * 60 * 1000);
  for (let n = 0; n < DAILY_COUNT; n++) {
    await scheduleOne(`daily-${n}`, { kind: "daily", n, plannedAt: null }, {
      type: SCHEDULE.DAILY,
      hour: base.getHours(),
      minute: (base.getMinutes() + n) % 60,
      channelId: CHANNEL_ID,
    });
  }
  for (let n = 0; n < WEEKLY_COUNT; n++) {
    await scheduleOne(`weekly-${n}`, { kind: "weekly", n, plannedAt: null }, {
      type: SCHEDULE.WEEKLY,
      weekday: ((base.getDay() + n) % 7) + 1,
      hour: base.getHours(),
      minute: (base.getMinutes() + 7 + n) % 60,
      channelId: CHANNEL_ID,
    });
  }
  out.push(`Scheduled ${ONCE_COUNT} one-off + ${DAILY_COUNT} daily + ${WEEKLY_COUNT} weekly = ${ONCE_COUNT + DAILY_COUNT + WEEKLY_COUNT}`);
  out.push(`First one-off at ${stamp(start)}, last at ${stamp(start + (ONCE_COUNT - 1) * step)}`);
  return out;
}

async function pendingSummary(): Promise<string[]> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  const counts: Record<string, number> = {};
  for (const item of all) {
    const kind = (item.content.data as Partial<PlanData> | undefined)?.kind ?? "unknown";
    counts[kind] = (counts[kind] ?? 0) + 1;
  }
  return [`PENDING total: ${all.length}`, ...Object.entries(counts).map(([k, v]) => `  ${k}: ${v}`)];
}

async function deliveredReport(): Promise<string[]> {
  const shown = await Notifications.getPresentedNotificationsAsync();
  const rows = shown
    .map((n) => {
      const data = n.request.content.data as Partial<PlanData> | undefined;
      const actual = toMs(n.date);
      const delta = data?.plannedAt ? Math.round((actual - data.plannedAt) / 1000) : null;
      return { actual, label: `${n.request.identifier} at ${stamp(actual)}${delta === null ? "" : ` (late ${delta}s)`}` };
    })
    .sort((a, b) => a.actual - b.actual);
  return [`DELIVERED and still in tray: ${rows.length}`, ...rows.map((r) => `  ${r.label}`)];
}

async function findLimit(): Promise<string[]> {
  const out: string[] = [];
  const base = Date.now() + 30 * 24 * 60 * 60 * 1000;
  let firstError: string | null = null;
  let accepted = 0;
  for (let i = 0; i < LIMIT_TEST_MAX; i++) {
    try {
      await scheduleOne(`limit-${i}`, { kind: "limit", n: i, plannedAt: null }, {
        type: SCHEDULE.DATE,
        date: new Date(base + i * 60 * 1000),
        channelId: CHANNEL_ID,
      });
      accepted++;
    } catch (error) {
      firstError = `call #${i} threw: ${error instanceof Error ? error.message : String(error)}`;
      break;
    }
  }
  const all = await Notifications.getAllScheduledNotificationsAsync();
  const kept = all.filter((x) => x.identifier.startsWith("limit-")).length;
  out.push(`Limit test: ${accepted} schedule calls accepted, ${kept} actually kept by the OS`);
  if (firstError) out.push(firstError);
  for (const item of all) {
    if (item.identifier.startsWith("limit-")) await Notifications.cancelScheduledNotificationAsync(item.identifier);
  }
  out.push("Limit-test notifications cancelled.");
  return out;
}

export default function App() {
  const [lines, setLines] = useState<string[]>(["Tap Permissions first."]);
  const [busy, setBusy] = useState(false);

  const run = useCallback(async (label: string, job: () => Promise<string[]>) => {
    setBusy(true);
    try {
      const result = await job();
      setLines([`[${stamp(Date.now())}] ${label} (${Platform.OS} ${String(Platform.Version)})`, ...result]);
    } catch (error) {
      setLines([`${label} FAILED: ${error instanceof Error ? error.message : String(error)}`]);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    // Every app open: show what the phone really delivered while the app was closed.
    void run("App opened", async () => [...(await pendingSummary()), ...(await deliveredReport())]);
  }, [run]);

  const buttons: Array<[string, () => Promise<string[]>]> = [
    ["Permissions", async () => [`Permission: ${await ensureReady()}`]],
    ["Schedule 80", async () => [...(await scheduleEighty()), ...(await pendingSummary())]],
    ["Pending", pendingSummary],
    ["Delivered", deliveredReport],
    ["Find OS limit", findLimit],
    [
      "Cancel all",
      async () => {
        await Notifications.cancelAllScheduledNotificationsAsync();
        await Notifications.dismissAllNotificationsAsync();
        return ["All cancelled and tray cleared."];
      },
    ],
  ];

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="dark" />
      <Text style={styles.title}>Reminder spike (task 0)</Text>
      <View style={styles.row}>
        {buttons.map(([label, job]) => (
          <TouchableOpacity key={label} style={styles.btn} disabled={busy} onPress={() => void run(label, job)}>
            <Text style={styles.btnText}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <ScrollView style={styles.log}>
        {lines.map((line, i) => (
          <Text key={i} style={styles.logText}>
            {line}
          </Text>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#fff", paddingTop: 48, paddingHorizontal: 12 },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  btn: { backgroundColor: "#111", paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8 },
  btnText: { color: "#fff", fontWeight: "700" },
  log: { flex: 1, borderTopWidth: 1, borderColor: "#ccc" },
  logText: { fontSize: 12, fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" },
});
