import * as SecureStore from "expo-secure-store";

/** Small settings kept in the phone's encrypted storage (Keychain on iPhone, Keystore on Android). */
export type StorageKey = "mm.session" | "mm.locale" | "mm.dismissed" | "mm.reminders" | "mm.theme";

/** Storage can fail (locked phone, restored backup). The app then simply behaves as if nothing was saved. */
export async function readSetting(key: StorageKey): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

export async function writeSetting(key: StorageKey, value: string | null): Promise<void> {
  try {
    if (value === null) await SecureStore.deleteItemAsync(key);
    // Readable only while the phone is unlocked, and never copied to another phone by a backup.
    else await SecureStore.setItemAsync(key, value, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  } catch {
    // Not saved: the person signs in again next time.
  }
}
