import { z } from 'zod';

import type { LineupFilters } from './filters';
import { bombsite, difficulty, localizedText, side, verification } from './schemas';

export type Point = { x: number; y: number };

export const mapLevel = z.object({ id: z.uuid(), name: localizedText, radar_path: z.string().nullable() });
export const mapCallout = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: localizedText,
  center: z.array(z.object({ level_id: z.uuid(), x: z.number(), y: z.number() })),
});

export const mapLineup = z.object({
  id: z.uuid(),
  name: localizedText,
  side,
  bombsite: bombsite.nullable(),
  difficulty,
  grenade_id: z.uuid(),
  verification,
  start_callout_id: z.uuid().nullable(),
  landing_callout_id: z.uuid().nullable(),
  start_x: z.number().nullable(),
  start_y: z.number().nullable(),
  landing_x: z.number().nullable(),
  landing_y: z.number().nullable(),
});

export type MapLevel = z.infer<typeof mapLevel>;
export type MapCallout = z.infer<typeof mapCallout>;
export type MapLineup = z.infer<typeof mapLineup>;
export type PlacedLineup = { lineup: MapLineup; start: Point | null; landing: Point };
export type Cluster = { key: string; at: Point; items: PlacedLineup[] };

/** An exact marker wins; otherwise the middle of the callout is used. Unplaceable lineups stay in the list only. */
export function placeLineups(lineups: MapLineup[], callouts: MapCallout[], levelId: string): PlacedLineup[] {
  const centers = new Map(callouts.map((c) => [c.id, c.center.find((p) => p.level_id === levelId)]));
  const at = (x: number | null, y: number | null, calloutId: string | null): Point | null => {
    if (x !== null && y !== null) return { x, y };
    const center = calloutId === null ? undefined : centers.get(calloutId);
    return center ? { x: center.x, y: center.y } : null;
  };
  return lineups.flatMap((lineup) => {
    const landing = at(lineup.landing_x, lineup.landing_y, lineup.landing_callout_id);
    if (!landing) return [];
    return [{ lineup, landing, start: at(lineup.start_x, lineup.start_y, lineup.start_callout_id) }];
  });
}

/** Points closer than a marker's own width become one marker with a count. */
export function cluster(items: PlacedLineup[], where: 'landing' | 'start', distance = 0.035): Cluster[] {
  const clusters: Cluster[] = [];
  for (const item of items) {
    const p = item[where];
    if (!p) continue;
    const near = clusters.find((c) => Math.hypot(c.at.x - p.x, c.at.y - p.y) < distance);
    if (near) near.items.push(item);
    else clusters.push({ key: item.lineup.id, at: p, items: [item] });
  }
  return clusters;
}

/** One side's colour, or neutral when both throw here. */
export function clusterSide(c: Cluster): 't' | 'ct' | 'both' {
  const first = c.items[0]?.lineup.side ?? 't';
  return c.items.every((i) => i.lineup.side === first) ? first : 'both';
}

/** The same rules as the search_lineups database function, for lineups already on the device. */
export function matchesFilters(l: MapLineup, f: LineupFilters): boolean {
  return (
    (!f.grenadeId || l.grenade_id === f.grenadeId) &&
    (!f.side || l.side === f.side) &&
    (!f.bombsite || l.bombsite === f.bombsite) &&
    (!f.difficulty || l.difficulty === f.difficulty) &&
    (!f.verifiedOnly || l.verification === 'verified')
  );
}
