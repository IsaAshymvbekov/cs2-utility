import { lookup, mapSummary } from '@cs2/domain';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { db } from '@/lib/supabase';

export function useMaps() {
  return useQuery({
    queryKey: ['maps'],
    queryFn: async ({ signal }) => {
      const { data } = await db()
        .from('map_summaries')
        .select('id, slug, name, is_active_duty, preview_path, lineup_count, grenade_ids')
        .eq('status', 'published')
        .order('sort_order')
        .abortSignal(signal)
        .throwOnError();
      return z.array(mapSummary).parse(data);
    },
  });
}

export function useGrenades() {
  return useQuery({
    queryKey: ['grenades'],
    queryFn: async ({ signal }) => {
      const { data } = await db()
        .from('grenades')
        .select('id, slug, name')
        .order('sort_order')
        .abortSignal(signal)
        .throwOnError();
      return z.array(lookup).parse(data);
    },
  });
}
