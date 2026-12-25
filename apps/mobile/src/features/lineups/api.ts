import {
  lineupDetail,
  lineupSummary,
  nextCursor,
  toSearchArgs,
  type Cursor,
  type LineupFilters,
} from '@cs2/domain';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { db } from '@/lib/supabase';

const SUMMARY = `id, name, side, bombsite, difficulty, verification, published_at,
  map:maps(slug, name), grenade:grenades(slug, name), technique:throw_techniques(slug, name),
  start_area:map_areas!lineups_start_area_id_map_id_fkey(name),
  target_area:map_areas!lineups_target_area_id_map_id_fkey(name)`;

const DETAIL = `${SUMMARY}, aim_description, verified_at, verified_game_build,
  author:users!lineups_author_id_fkey(username),
  steps:lineup_steps(id, position, instruction),
  media:lineup_media(id, kind, role, storage_path, blurhash, sort_order)`;

const summaries = z.array(lineupSummary);

export function useLineupSearch(filters: LineupFilters, enabled = true) {
  return useInfiniteQuery({
    queryKey: ['lineups', 'search', filters],
    enabled,
    initialPageParam: undefined as Cursor | undefined,
    placeholderData: keepPreviousData,
    queryFn: async ({ pageParam, signal }) => {
      const { data } = await db()
        .rpc('search_lineups', toSearchArgs(filters, pageParam))
        .select(SUMMARY)
        .abortSignal(signal)
        .throwOnError();
      return summaries.parse(data);
    },
    getNextPageParam: (last) => nextCursor(last),
  });
}

export function useNewLineups() {
  return useQuery({
    queryKey: ['lineups', 'new'],
    queryFn: async ({ signal }) => {
      const { data } = await db()
        .rpc('search_lineups', toSearchArgs({}, undefined, 5))
        .select(SUMMARY)
        .abortSignal(signal)
        .throwOnError();
      return summaries.parse(data);
    },
  });
}

export function usePopularLineups() {
  return useQuery({
    queryKey: ['lineups', 'popular'],
    queryFn: async ({ signal }) => {
      const { data } = await db()
        .from('lineups')
        .select(SUMMARY)
        .eq('status', 'published')
        .gt('favorite_count', 0)
        .order('favorite_count', { ascending: false })
        .order('id', { ascending: false })
        .limit(5)
        .abortSignal(signal)
        .throwOnError();
      return summaries.parse(data);
    },
  });
}

/** Verified lineups on the map the player last looked at. */
export function useRecommendedLineups(mapId: string | undefined) {
  return useQuery({
    queryKey: ['lineups', 'recommended', mapId],
    enabled: mapId !== undefined,
    queryFn: async ({ signal }) => {
      const { data } = await db()
        .rpc('search_lineups', toSearchArgs({ mapId, verifiedOnly: true }))
        .select(SUMMARY)
        .abortSignal(signal)
        .throwOnError();
      return summaries.parse(data);
    },
  });
}

/** Keeps the order of the ids; lineups that no longer exist are left out. */
export function useLineupsByIds(ids: string[]) {
  return useQuery({
    queryKey: ['lineups', 'ids', ids],
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) => {
      if (ids.length === 0) return [];
      const { data } = await db()
        .from('lineups')
        .select(SUMMARY)
        .eq('status', 'published')
        .in('id', ids)
        .abortSignal(signal)
        .throwOnError();
      const byId = new Map(summaries.parse(data).map((row) => [row.id, row]));
      return ids.flatMap((id) => byId.get(id) ?? []);
    },
  });
}

/** Resolves to null when the lineup does not exist or is not public. */
export function useLineup(id: string) {
  const valid = z.uuid().safeParse(id).success;
  return useQuery({
    queryKey: ['lineups', 'detail', id],
    queryFn: async ({ signal }) => {
      if (!valid) return null;
      const { data } = await db()
        .from('lineups')
        .select(DETAIL)
        .eq('id', id)
        .order('position', { referencedTable: 'lineup_steps' })
        .order('sort_order', { referencedTable: 'lineup_media' })
        .abortSignal(signal)
        .maybeSingle()
        .throwOnError();
      return data ? lineupDetail.parse(data) : null;
    },
  });
}
