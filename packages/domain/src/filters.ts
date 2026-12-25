import type { Bombsite, Difficulty, LineupSummary, Side } from './schemas';

export const PAGE_SIZE = 20;

export type LineupFilters = {
  query?: string;
  mapId?: string;
  grenadeId?: string;
  side?: Side;
  bombsite?: Bombsite;
  difficulty?: Difficulty;
  targetCalloutId?: string;
  verifiedOnly?: boolean;
};

export type Cursor = { publishedAt: string; id: string };

/** Arguments for the search_lineups database function. Unset filters are left out. */
export function toSearchArgs(filters: LineupFilters, cursor?: Cursor, limit = PAGE_SIZE) {
  const query = filters.query?.trim();
  return {
    ...(query ? { p_query: query } : {}),
    ...(filters.mapId ? { p_map: filters.mapId } : {}),
    ...(filters.grenadeId ? { p_grenade: filters.grenadeId } : {}),
    ...(filters.side ? { p_side: filters.side } : {}),
    ...(filters.bombsite ? { p_bombsite: filters.bombsite } : {}),
    ...(filters.difficulty ? { p_difficulty: filters.difficulty } : {}),
    ...(filters.targetCalloutId ? { p_target_callout: filters.targetCalloutId } : {}),
    ...(filters.verifiedOnly ? { p_verified_only: true } : {}),
    ...(cursor ? { p_before: cursor.publishedAt, p_before_id: cursor.id } : {}),
    p_limit: limit,
  };
}

/** A short page means there is nothing after it. */
export function nextCursor(page: LineupSummary[], limit = PAGE_SIZE): Cursor | undefined {
  const last = page.at(-1);
  return last && page.length === limit
    ? { publishedAt: last.published_at, id: last.id }
    : undefined;
}

/** Most recent first, no duplicates, capped. */
export function pushRecent(list: string[], id: string, max = 20): string[] {
  return [id, ...list.filter((item) => item !== id)].slice(0, max);
}
