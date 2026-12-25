import { mapCallout, mapLevel, mapLineup } from '@cs2/domain';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { db } from '@/lib/supabase';

const plan = z.object({ levels: z.array(mapLevel), callouts: z.array(mapCallout) });

/** Drawings of a map and where its callouts are on them. */
export function useMapPlan(mapId: string) {
  return useQuery({
    queryKey: ['maps', 'plan', mapId],
    queryFn: async ({ signal }) => {
      const { data } = await db()
        .from('maps')
        .select('levels:map_levels(id, name, radar_path), callouts:map_callouts(id, slug, name, center:map_coordinates(level_id, x, y))')
        .eq('id', mapId)
        .eq('callouts.center.kind', 'center')
        .order('sort_order', { referencedTable: 'map_levels' })
        .abortSignal(signal)
        .single()
        .throwOnError();
      return plan.parse(data);
    },
  });
}

/** Everything the map needs about its lineups, in one light request. Filters then run on the device. */
export function useMapLineups(mapId: string) {
  return useQuery({
    queryKey: ['lineups', 'map', mapId],
    queryFn: async ({ signal }) => {
      const { data } = await db()
        .from('lineups')
        .select(
          `id, name, side, bombsite, difficulty, grenade_id, verification, start_callout_id, landing_callout_id,
           start_x, start_y, landing_x, landing_y`,
        )
        .eq('map_id', mapId)
        .eq('status', 'published')
        .order('id')
        .limit(1000)
        .abortSignal(signal)
        .throwOnError();
      return z.array(mapLineup).parse(data);
    },
  });
}
