import { pushRecent, type Language } from '@cs2/domain';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { kv } from './kv';

type DeviceState = {
  /** null follows the phone's language. */
  language: Language | null;
  favoriteIds: string[];
  recentLineupIds: string[];
  recentMapSlugs: string[];
  setLanguage: (language: Language | null) => void;
  toggleFavorite: (lineupId: string) => void;
  viewedLineup: (lineupId: string) => void;
  viewedMap: (slug: string) => void;
  clearHistory: () => void;
};

/** Everything kept on this device. Favourites will sync to the account after sign-in. */
export const useDevice = create<DeviceState>()(
  persist(
    (set) => ({
      language: null,
      favoriteIds: [],
      recentLineupIds: [],
      recentMapSlugs: [],
      setLanguage: (language) => set({ language }),
      toggleFavorite: (id) =>
        set((s) => ({
          favoriteIds: s.favoriteIds.includes(id)
            ? s.favoriteIds.filter((x) => x !== id)
            : [id, ...s.favoriteIds],
        })),
      viewedLineup: (id) => set((s) => ({ recentLineupIds: pushRecent(s.recentLineupIds, id) })),
      viewedMap: (slug) => set((s) => ({ recentMapSlugs: pushRecent(s.recentMapSlugs, slug, 6) })),
      clearHistory: () => set({ recentLineupIds: [], recentMapSlugs: [] }),
    }),
    { name: 'device', version: 1, storage: createJSONStorage(() => kv) },
  ),
);
