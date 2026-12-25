import { pushRecent, type KeyBindings, type KeyboardInput, type Language } from '@cs2/domain';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { kv } from './kv';

type DeviceState = {
  /** null follows the phone's language. */
  language: Language | null;
  favoriteIds: string[];
  recentLineupIds: string[];
  recentMapSlugs: string[];
  /** Only keys that differ from the game's defaults. */
  keyBindings: KeyBindings;
  setLanguage: (language: Language | null) => void;
  toggleFavorite: (lineupId: string) => void;
  viewedLineup: (lineupId: string) => void;
  viewedMap: (slug: string) => void;
  clearHistory: () => void;
  setKeyBinding: (input: KeyboardInput, key: string) => void;
  resetKeyBindings: () => void;
};

/** Everything kept on this device. Favourites will sync to the account after sign-in. */
export const useDevice = create<DeviceState>()(
  persist(
    (set) => ({
      language: null,
      favoriteIds: [],
      recentLineupIds: [],
      recentMapSlugs: [],
      keyBindings: {},
      setLanguage: (language) => set({ language }),
      toggleFavorite: (id) =>
        set((s) => ({
          favoriteIds: s.favoriteIds.includes(id)
            ? s.favoriteIds.filter((x) => x !== id)
            : [id, ...s.favoriteIds],
        })),
      viewedLineup: (id) => set((s) => ({ recentLineupIds: pushRecent(s.recentLineupIds, id) })),
      viewedMap: (slug) => set((s) => ({ recentMapSlugs: pushRecent(s.recentMapSlugs, slug, 6) })),
      setKeyBinding: (input, key) => set((s) => ({ keyBindings: { ...s.keyBindings, [input]: key } })),
      resetKeyBindings: () => set({ keyBindings: {} }),
      clearHistory: () => set({ recentLineupIds: [], recentMapSlugs: [] }),
    }),
    { name: 'device', version: 1, storage: createJSONStorage(() => kv) },
  ),
);
