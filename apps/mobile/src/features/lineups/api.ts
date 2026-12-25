import {
  lineupDetail,
  lineupSummary,
  nextCursor,
  toSearchArgs,
  type Cursor,
  type LineupDetail,
  type LineupFilters,
} from '@cs2/domain';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { db } from '@/lib/supabase';

const SUMMARY = `id, name, side, bombsite, difficulty, verification, published_at,
  map:maps(slug, name), grenade:grenades(slug, name), 
  main_throw:lineup_throw_mechanics(technique:throw_techniques(slug, name))`;

const CALLOUT = 'id, name, alt_names, description';

const DETAIL = `id, name, side, bombsite, difficulty, verification, published_at, description, tip,
  verified_at, verified_game_build,
  map:maps(id, slug, name), grenade:grenades(id, slug, name),
  author:users!lineups_author_id_fkey(username),
  start:map_callouts!lineups_start_callout_fkey(${CALLOUT}),
  landing:map_callouts!lineups_landing_callout_fkey(${CALLOUT}),
  target:map_callouts!lineups_target_callout_fkey(${CALLOUT}),
  coverage:lineup_coverage_areas(role, callout:map_callouts(${CALLOUT})),
  steps:lineup_steps(id, position, stage, title, instruction,
    screenshots:lineup_screenshots(id, sort_order, storage_path, description, annotations, verification, blurhash)),
  throws:lineup_throw_mechanics(id, position, movement, direction, requires_jump, requires_crouch, release_timing, note,
    technique:throw_techniques(slug, name), actions:lineup_actions(id, beat, sort_order, input, action, delay_ms)),
  videos:lineup_videos(id, title, original_url, storage_path, start_seconds, sort_order,
    source:video_sources(platform, creator_name, permission)),
  history:lineup_verification_history(id, status, game_build, notes, created_at)`;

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
        .eq('main_throw.position', 1)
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
        .eq('main_throw.position', 1)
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
        .eq('main_throw.position', 1)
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
        .eq('main_throw.position', 1)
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
        .eq('main_throw.position', 1)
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
        .order('position', { referencedTable: 'lineup_throw_mechanics' })
        .order('sort_order', { referencedTable: 'lineup_videos' })
        .order('created_at', { referencedTable: 'lineup_verification_history', ascending: false })
        .abortSignal(signal)
        .maybeSingle()
        .throwOnError();
      if (!data) return null;
      const lineup = lineupDetail.parse(data);
      for (const step of lineup.steps) step.screenshots.sort((a, b) => a.sort_order - b.sort_order);
      return lineup;
    },
  });
}

/** Other lineups with the same grenade and target. */
export function useAlternatives(lineup: LineupDetail) {
  return useQuery({
    queryKey: ['lineups', 'alternatives', lineup.id],
    queryFn: async ({ signal }) => {
      const filters = { mapId: lineup.map.id, grenadeId: lineup.grenade.id, targetCalloutId: lineup.target.id, side: lineup.side };
      const { data } = await db()
        .rpc('search_lineups', toSearchArgs(filters, undefined, 4))
        .select(SUMMARY)
        .eq('main_throw.position', 1)
        .abortSignal(signal)
        .throwOnError();
      return summaries.parse(data).filter((row) => row.id !== lineup.id).slice(0, 3);
    },
  });
}
