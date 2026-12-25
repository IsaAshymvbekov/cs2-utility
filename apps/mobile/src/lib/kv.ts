import Storage from 'expo-sqlite/kv-store';

/** Synchronous key-value storage: SQLite on devices, localStorage on web. */
export const kv = {
  getItem: (key: string): string | null => Storage.getItemSync(key),
  setItem: (key: string, value: string): void => Storage.setItemSync(key, value),
  removeItem: (key: string): void => {
    Storage.removeItemSync(key);
  },
};
