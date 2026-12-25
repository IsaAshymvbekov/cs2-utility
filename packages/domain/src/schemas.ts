import { z } from 'zod';

export const localizedText = z.object({ en: z.string().min(1) }).catchall(z.string());

export const side = z.enum(['t', 'ct']);
export const bombsite = z.enum(['a', 'b']);
export const difficulty = z.enum(['easy', 'medium', 'hard']);
export const verification = z.enum(['demo', 'unverified', 'verified', 'outdated']);

export const mapSummary = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  is_active_duty: z.boolean(),
  preview_path: z.string().nullable(),
  lineup_count: z.number().int(),
  grenade_ids: z.array(z.uuid()),
});

export const lookup = z.object({ id: z.uuid(), slug: z.string(), name: localizedText });

export const lineupSummary = z.object({
  id: z.uuid(),
  name: localizedText,
  side,
  bombsite: bombsite.nullable(),
  difficulty,
  verification,
  // Kept as the exact string: it is sent back as the pagination cursor.
  published_at: z.string(),
  map: z.object({ slug: z.string(), name: z.string() }),
  grenade: z.object({ slug: z.string(), name: localizedText }),
  technique: z.object({ slug: z.string(), name: localizedText }),
  start_area: z.object({ name: localizedText }),
  target_area: z.object({ name: localizedText }),
});

export const lineupMedia = z.object({
  id: z.uuid(),
  kind: z.enum(['image', 'video']),
  role: z.enum(['preview', 'start_position', 'crosshair', 'landing', 'step']),
  storage_path: z.string(),
  blurhash: z.string().nullable(),
  sort_order: z.number(),
});

export const lineupDetail = lineupSummary.extend({
  aim_description: localizedText,
  verified_at: z.string().nullable(),
  verified_game_build: z.string().nullable(),
  author: z.object({ username: z.string() }).nullable(),
  steps: z.array(z.object({ id: z.uuid(), position: z.number().int(), instruction: localizedText })),
  media: z.array(lineupMedia),
});

export type Side = z.infer<typeof side>;
export type Bombsite = z.infer<typeof bombsite>;
export type Difficulty = z.infer<typeof difficulty>;
export type Verification = z.infer<typeof verification>;
export type MapSummary = z.infer<typeof mapSummary>;
export type Lookup = z.infer<typeof lookup>;
export type LineupSummary = z.infer<typeof lineupSummary>;
export type LineupDetail = z.infer<typeof lineupDetail>;
