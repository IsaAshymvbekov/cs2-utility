import * as SecureStore from 'expo-secure-store';

// Some devices refuse values over 2048 bytes, and a session is larger, so it is stored in parts.
const PART = 1800;
const partKey = (key: string, i: number) => `${key}.${i}`;

async function remove(key: string) {
  const count = Number(await SecureStore.getItemAsync(key));
  for (let i = 0; i < (count || 0); i += 1) await SecureStore.deleteItemAsync(partKey(key, i));
  await SecureStore.deleteItemAsync(key);
}

/** Keeps the sign-in session in the device's encrypted storage. */
export const authStorage = {
  async getItem(key: string): Promise<string | null> {
    const count = Number(await SecureStore.getItemAsync(key));
    if (!count) return null;
    const parts = await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(partKey(key, i))));
    return parts.every((p) => p !== null) ? parts.join('') : null;
  },
  async setItem(key: string, value: string): Promise<void> {
    await remove(key);
    const count = Math.ceil(value.length / PART);
    for (let i = 0; i < count; i += 1) await SecureStore.setItemAsync(partKey(key, i), value.slice(i * PART, (i + 1) * PART));
    await SecureStore.setItemAsync(key, String(count));
  },
  removeItem: remove,
};
