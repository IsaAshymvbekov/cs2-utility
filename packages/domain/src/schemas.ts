import { z } from 'zod';

import { throwAction } from './throw';

export const localizedText = z
  .object({ en: z.string().optional(), ru: z.string().optional() })
  .refine((t) => Boolean(t.en?.trim() || t.ru?.trim()));

export const side = z.enum(['t', 'ct']);
export const bombsite = z.enum(['a', 'b']);
export const difficulty = z.enum(['easy', 'medium', 'hard']);
export const verification = z.enum(['demo', 'pending', 'verified', 'needs_retesting', 'outdated', 'rejected']);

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

const technique = z.object({ slug: z.string(), name: localizedText });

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
  throws: z.array(z.object({ position: z.number().int(), technique })),
  pictures: z.array(z.object({ stage: z.string(), screenshots: z.array(z.object({ storage_path: z.string(), sort_order: z.number() })) })),
});

const callout = z.object({
  id: z.uuid(),
  name: localizedText,
  alt_names: z.array(z.string()),
  description: localizedText.nullable(),
});

const point = z.number().min(0).max(1);
export const annotation = z.discriminatedUnion('type', [
  z.object({ type: z.literal('circle'), x: point, y: point, r: z.number().min(0.005).max(0.5) }),
  z.object({ type: z.literal('crosshair'), x: point, y: point }),
  z.object({ type: z.literal('arrow'), x: point, y: point, x2: point, y2: point }),
]);

export const screenshot = z.object({
  id: z.uuid(),
  sort_order: z.number(),
  storage_path: z.string(),
  description: localizedText,
  annotations: z.array(annotation),
  verification,
  blurhash: z.string().nullable(),
});

export const lineupStep = z.object({
  id: z.uuid(),
  position: z.number().int(),
  stage: z.enum(['start_position', 'crosshair', 'throw', 'result', 'extra']),
  title: localizedText.nullable(),
  instruction: localizedText,
  screenshots: z.array(screenshot),
});

export const throwVariant = z.object({
  id: z.uuid(),
  position: z.number().int(),
  technique,
  movement: z.enum(['none', 'walk', 'run']),
  direction: z
    .enum(['forward', 'back', 'left', 'right', 'forward_left', 'forward_right', 'back_left', 'back_right'])
    .nullable(),
  requires_jump: z.boolean(),
  requires_crouch: z.boolean(),
  release_timing: localizedText.nullable(),
  note: localizedText.nullable(),
  actions: z.array(throwAction),
});

export const lineupVideo = z.object({
  id: z.uuid(),
  title: z.string(),
  original_url: z.url({ protocol: /^https$/ }).nullable(),
  storage_path: z.string().nullable(),
  start_seconds: z.number().int(),
  sort_order: z.number(),
  source: z.object({
    platform: z.enum(['youtube', 'twitch', 'other', 'upload']),
    creator_name: z.string(),
    permission: z.enum(['link_only', 'embed', 'hosted']),
  }),
});

export const lineupDetail = lineupSummary.omit({ pictures: true }).extend({
  map: z.object({ id: z.uuid(), slug: z.string(), name: z.string() }),
  grenade: z.object({ id: z.uuid(), slug: z.string(), name: localizedText }),
  description: localizedText.nullable(),
  tip: localizedText.nullable(),
  verified_at: z.string().nullable(),
  verified_game_build: z.string().nullable(),
  author: z.object({ username: z.string() }).nullable(),
  start: callout,
  landing: callout,
  target: callout,
  coverage: z.array(z.object({ role: z.enum(['primary', 'secondary', 'blocks']), callout })),
  steps: z.array(lineupStep),
  throws: z.array(throwVariant),
  videos: z.array(lineupVideo),
  history: z.array(
    z.object({
      id: z.uuid(),
      status: verification,
      game_build: z.string().nullable(),
      notes: z.string().nullable(),
      created_at: z.string(),
    }),
  ),
});

export type Side = z.infer<typeof side>;
export type Bombsite = z.infer<typeof bombsite>;
export type Difficulty = z.infer<typeof difficulty>;
export type Verification = z.infer<typeof verification>;
export type MapSummary = z.infer<typeof mapSummary>;
export type Lookup = z.infer<typeof lookup>;
export type LineupSummary = z.infer<typeof lineupSummary>;
export type LineupDetail = z.infer<typeof lineupDetail>;
export type LineupStep = z.infer<typeof lineupStep>;
export type Screenshot = z.infer<typeof screenshot>;
export type Annotation = z.infer<typeof annotation>;
export type ThrowVariant = z.infer<typeof throwVariant>;
export type LineupVideo = z.infer<typeof lineupVideo>;

/** Position 1 is the main way to throw a lineup; the rest are alternatives. */
export function mainTechnique(lineup: Pick<LineupSummary, 'throws'>): Lookup['name'] | undefined {
  return lineup.throws.find((t) => t.position === 1)?.technique.name;
}

/** Picture for a list: the result if there is one, otherwise any stage. */
export function coverPicture(lineup: LineupSummary): string | undefined {
  const withPictures = lineup.pictures.filter((p) => p.screenshots.length > 0);
  const best = withPictures.find((p) => p.stage === 'result') ?? withPictures[0];
  return best?.screenshots.reduce((a, b) => (b.sort_order < a.sort_order ? b : a)).storage_path;
}
