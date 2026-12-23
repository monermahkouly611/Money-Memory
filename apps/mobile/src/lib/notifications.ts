import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

/** The only file that talks to the phone's notification system. All reminders are local: no server, no push. */
const CHANNEL = "reminders";

export type Permission = "granted" | "denied" | "undetermined";

export interface ScheduledText {
  id: string;
  at: Date;
  title: string;
  body: string;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

function toPermission(status: Notifications.NotificationPermissionsStatus): Permission {
  if (status.granted) return "granted";
  return status.canAskAgain ? "undetermined" : "denied";
}

export async function getPermission(): Promise<Permission> {
  try {
    return toPermission(await Notifications.getPermissionsAsync());
  } catch {
    return "denied";
  }
}

export async function askPermission(channelName: string): Promise<Permission> {
  try {
    // Android 13 shows its question only after the app has a channel.
    await ensureChannel(channelName);
    return toPermission(await Notifications.requestPermissionsAsync());
  } catch {
    return "denied";
  }
}

async function ensureChannel(name: string): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL, { name, importance: Notifications.AndroidImportance.DEFAULT });
}

/** Runs one at a time, so two quick changes can never leave a mix of old and new reminders. */
let queue: Promise<void> = Promise.resolve();

/** Replaces everything that is scheduled with this list. An empty list removes all reminders. */
export function replaceScheduled(items: readonly ScheduledText[], channelName: string): Promise<void> {
  queue = queue
    .catch(() => undefined)
    .then(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (items.length === 0) return;
      await ensureChannel(channelName);
      for (const item of items) {
        await Notifications.scheduleNotificationAsync({
          identifier: item.id,
          content: { title: item.title, body: item.body },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: item.at, channelId: CHANNEL },
        });
      }
    });
  return queue;
}

/** Calls back when the person taps a reminder while the app is running or in the background. */
export function onReminderTap(handler: () => void): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener(handler);
  return () => subscription.remove();
}
