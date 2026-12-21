import * as SecureStore from "expo-secure-store";

const KEY = "session_token";

const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export async function loadToken(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY, OPTIONS);
}

export async function saveToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(KEY, token, OPTIONS);
}

export async function deleteToken(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY, OPTIONS);
}
