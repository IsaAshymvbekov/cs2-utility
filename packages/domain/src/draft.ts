import { z } from 'zod';

import { annotation, bombsite, difficulty, side, verification, type Annotation } from './schemas';
import type { LocalizedText } from './text';
import type { Point } from './map-view';
import { throwInput, type ThrowAction, type ThrowInput } from './throw';

export const mainStages = ['start_position', 'crosshair', 'throw', 'result'] as const;
export type MainStage = (typeof mainStages)[number];

export type DraftText = { ru: string; en: string };
export type DraftShot = { key: string; storage_path: string; annotations: Annotation[] };
export type DraftStep = { stage: MainStage | 'extra'; instruction: DraftText; screenshots: DraftShot[] };
export type DraftAction = { key: string; beat: number; input: ThrowInput; action: ThrowAction['action'] };
export type DraftThrow = { key: string; techniqueId: string; techniqueSlug: string; timing: DraftText; actions: DraftAction[] };
export type DraftVideo = { key: string; url: string; title: string; creator: string; start: number; embed: boolean };
export type CoverageRole = 'primary' | 'secondary' | 'blocks';

export type Draft = {
  id: string;
  mapId: string;
  grenadeId: string;
  side: z.infer<typeof side>;
  bombsite: z.infer<typeof bombsite> | null;
  difficulty: z.infer<typeof difficulty>;
  name: DraftText;
  description: DraftText;
  tip: DraftText;
  startId: string | null;
  landingId: string | null;
  targetId: string | null;
  /** Exact places on the plan, when someone marked them. */
  points: { levelId: string | null; start: Point | null; landing: Point | null };
  coverage: { calloutId: string; role: CoverageRole }[];
  steps: DraftStep[];
  throws: DraftThrow[];
  videos: DraftVideo[];
};

export const emptyText = (): DraftText => ({ ru: '', en: '' });
const hasText = (t: DraftText) => t.ru.trim() !== '' || t.en.trim() !== '';

export const noPoints = (): Draft['points'] => ({ levelId: null, start: null, landing: null });

export function emptyDraft(id: string, mapId: string, grenadeId: string): Draft {
  return {
    id, mapId, grenadeId, side: 't', bombsite: null, difficulty: 'medium',
    name: emptyText(), description: emptyText(), tip: emptyText(),
    startId: null, landingId: null, targetId: null, points: noPoints(), coverage: [],
    steps: mainStages.map((stage) => ({ stage, instruction: emptyText(), screenshots: [] })),
    throws: [], videos: [],
  };
}

type Preset = [beat: number, input: ThrowInput, action: ThrowAction['action']][];
const jump: Preset = [[1, 'primary_attack', 'hold'], [2, 'jump', 'press'], [3, 'primary_attack', 'release']];
const running: Preset = [[1, 'primary_attack', 'hold'], [2, 'forward', 'hold'], [3, 'primary_attack', 'release'], [4, 'forward', 'release']];
const runningJump: Preset = [
  [1, 'primary_attack', 'hold'], [2, 'forward', 'hold'], [2, 'jump', 'press'], [3, 'primary_attack', 'release'], [4, 'forward', 'release'],
];

/** Starting points only: whoever tests the lineup corrects the order. */
const presets: Record<string, Preset> = {
  'left-click': [[1, 'primary_attack', 'hold'], [2, 'primary_attack', 'release']],
  'right-click': [[1, 'secondary_attack', 'hold'], [2, 'secondary_attack', 'release']],
  'both-clicks': [
    [1, 'primary_attack', 'hold'], [1, 'secondary_attack', 'hold'], [2, 'primary_attack', 'release'], [2, 'secondary_attack', 'release'],
  ],
  'jump-throw': jump,
  'w-jump-throw': runningJump,
  'run-jump-throw': runningJump,
  'run-throw': running,
  'w-run-throw': running,
  'walk-throw': [
    [1, 'primary_attack', 'hold'], [2, 'walk', 'hold'], [2, 'forward', 'hold'], [3, 'primary_attack', 'release'], [4, 'walk', 'release'], [4, 'forward', 'release'],
  ],
  'crouch-throw': [[1, 'crouch', 'hold'], [2, 'primary_attack', 'hold'], [3, 'primary_attack', 'release'], [4, 'crouch', 'release']],
  'crouch-jump-throw': [
    [1, 'primary_attack', 'hold'], [2, 'crouch', 'hold'], [3, 'jump', 'press'], [4, 'primary_attack', 'release'], [5, 'crouch', 'release'],
  ],
};

export function presetActions(slug: string, newKey: () => string): DraftAction[] {
  return (presets[slug] ?? presets['left-click'] ?? []).map(([beat, input, action]) => ({ key: newKey(), beat, input, action }));
}

/** Beats are renumbered 1, 2, 3... after an edit; actions keep their order. */
export function renumber(actions: DraftAction[]): DraftAction[] {
  let beat = 0;
  let previous: number | undefined;
  return actions.map((a) => {
    if (a.beat !== previous) beat += 1;
    previous = a.beat;
    return { ...a, beat };
  });
}

/** Moves an action into the same moment as the one before it, or splits it off again. */
export function toggleTogether(actions: DraftAction[], index: number): DraftAction[] {
  const before = actions[index - 1];
  const current = actions[index];
  if (!before || !current) return actions;
  if (current.beat === before.beat) {
    return actions.map((a, i) => (i >= index ? { ...a, beat: a.beat + 1 } : a));
  }
  return renumber(actions.map((a, i) => (i === index ? { ...a, beat: before.beat } : a)));
}

/** Movement follows from the keys, so it can never contradict them. */
export function describeMovement(actions: Pick<DraftAction, 'input'>[]) {
  const has = (input: ThrowInput) => actions.some((a) => a.input === input);
  const along = has('forward') ? 'forward' : has('back') ? 'back' : null;
  const across = has('left') ? 'left' : has('right') ? 'right' : null;
  const direction = along && across ? (`${along}_${across}` as const) : (along ?? across);
  return { movement: direction === null ? 'none' : has('walk') ? 'walk' : 'run', direction } as const;
}

export type Problem =
  | 'name' | 'start' | 'landing' | 'target' | 'coverage' | 'throw' | 'release' | 'duplicateKey' | 'instruction' | 'video';

/** What stops a draft from being saved. */
export function saveProblems(d: Draft): Problem[] {
  const problems: Problem[] = [];
  if (!hasText(d.name)) problems.push('name');
  const clash = d.throws.some((t) => new Set(t.actions.map((a) => `${a.beat}-${a.input}`)).size < t.actions.length);
  if (clash) problems.push('duplicateKey');
  if (d.videos.some((v) => !/^https:\/\/\S+$/.test(v.url.trim()) || !v.title.trim() || !v.creator.trim())) problems.push('video');
  return problems;
}

/** What is still missing before players may see it. */
export function publishProblems(d: Draft): Problem[] {
  const problems = saveProblems(d);
  if (!d.startId) problems.push('start');
  if (!d.landingId) problems.push('landing');
  if (!d.targetId) problems.push('target');
  if (!d.coverage.some((c) => c.role === 'primary')) problems.push('coverage');
  if (d.throws.length === 0) problems.push('throw');
  const releases = (t: DraftThrow) =>
    t.actions.some((a) => (a.input === 'primary_attack' || a.input === 'secondary_attack') && a.action !== 'hold');
  if (!d.throws.every(releases)) problems.push('release');
  if (d.steps.some((s) => !hasText(s.instruction))) problems.push('instruction');
  return problems;
}

/** Both languages filled in, wherever there is any text. */
export function isTranslated(d: Draft): boolean {
  return [d.name, d.description, d.tip, ...d.steps.map((s) => s.instruction), ...d.throws.map((t) => t.timing)].every(
    (t) => !hasText(t) || (t.ru.trim() !== '' && t.en.trim() !== ''),
  );
}

function packText(t: DraftText): Record<string, string> | null {
  const entries = Object.entries(t).map(([k, v]) => [k, v.trim()] as const).filter(([, v]) => v !== '');
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

const stageNames: Record<DraftStep['stage'], DraftText> = {
  start_position: { ru: 'Исходная позиция', en: 'Starting position' },
  crosshair: { ru: 'Прицел', en: 'Crosshair' },
  throw: { ru: 'Движение и бросок', en: 'Movement and throw' },
  result: { ru: 'Результат', en: 'Result' },
  extra: { ru: 'Дополнительный шаг', en: 'Extra step' },
};

/** Argument of the save_lineup database function. Stages without any text are left out. */
export function toPayload(d: Draft) {
  return {
    id: d.id, map_id: d.mapId, grenade_id: d.grenadeId, side: d.side, bombsite: d.bombsite, difficulty: d.difficulty,
    name: packText(d.name), description: packText(d.description), tip: packText(d.tip),
    start_callout_id: d.startId, landing_callout_id: d.landingId, target_callout_id: d.targetId,
    points: { level_id: d.points.levelId, start: d.points.start, landing: d.points.landing },
    coverage: d.coverage.map((c) => ({ callout_id: c.calloutId, role: c.role })),
    steps: d.steps
      .filter((s) => hasText(s.instruction) || s.screenshots.length > 0)
      .map((s) => ({
        stage: s.stage,
        // A picture without words is still worth keeping, so it gets the stage name.
        instruction: packText(s.instruction) ?? stageNames[s.stage],
        screenshots: s.screenshots.map((shot) => ({
          storage_path: shot.storage_path,
          description: packText(s.instruction) ?? stageNames[s.stage],
          annotations: shot.annotations,
        })),
      })),
    throws: d.throws.map((t) => ({
      technique_id: t.techniqueId,
      ...describeMovement(t.actions),
      release_timing: packText(t.timing),
      actions: t.actions.map(({ beat, input, action }) => ({ beat, input, action })),
    })),
    videos: d.videos.map((v) => ({
      platform: /youtu\.?be/.test(v.url) ? 'youtube' : /twitch\.tv/.test(v.url) ? 'twitch' : 'other',
      creator_name: v.creator.trim(), permission: v.embed ? 'embed' : 'link_only',
      title: v.title.trim(), url: v.url.trim(), start_seconds: v.start,
    })),
  };
}

const partialText = z.object({ ru: z.string().optional(), en: z.string().optional() }).nullable();

/** A lineup as stored, complete or not. */
export const draftRow = z.object({
  id: z.uuid(), map_id: z.uuid(), grenade_id: z.uuid(), side, bombsite: bombsite.nullable(), difficulty,
  name: partialText, description: partialText, tip: partialText,
  status: z.enum(['draft', 'published', 'archived']), verification, verified_game_build: z.string().nullable(),
  start_callout_id: z.uuid().nullable(), landing_callout_id: z.uuid().nullable(), target_callout_id: z.uuid().nullable(),
  start_level_id: z.uuid().nullable(), landing_level_id: z.uuid().nullable(),
  start_x: z.number().nullable(), start_y: z.number().nullable(), landing_x: z.number().nullable(), landing_y: z.number().nullable(),
  coverage: z.array(z.object({ callout_id: z.uuid(), role: z.enum(['primary', 'secondary', 'blocks']) })),
  steps: z.array(z.object({
    stage: z.enum([...mainStages, 'extra']), position: z.number(), instruction: partialText,
    screenshots: z.array(z.object({ id: z.uuid(), sort_order: z.number(), storage_path: z.string(), annotations: z.array(annotation) })),
  })),
  throws: z.array(z.object({
    id: z.uuid(), position: z.number(), technique: z.object({ id: z.uuid(), slug: z.string() }), release_timing: partialText,
    actions: z.array(z.object({
      id: z.uuid(), beat: z.number(), sort_order: z.number(), input: throwInput, action: z.enum(['press', 'hold', 'release']),
    })),
  })),
  videos: z.array(z.object({
    id: z.uuid(), title: z.string(), original_url: z.string().nullable(), start_seconds: z.number(), sort_order: z.number(),
    source: z.object({ creator_name: z.string(), permission: z.enum(['link_only', 'embed', 'hosted']) }),
  })),
});
export type DraftRow = z.infer<typeof draftRow>;

const unpackText = (t: LocalizedText | null): DraftText => ({ ru: t?.ru ?? '', en: t?.en ?? '' });
const point = (x: number | null, y: number | null): Point | null => (x === null || y === null ? null : { x, y });
const byOrder = <T extends { sort_order: number }>(rows: T[]) => [...rows].sort((a, b) => a.sort_order - b.sort_order);

export function fromRow(row: DraftRow): Draft {
  const steps = [...row.steps].sort((a, b) => a.position - b.position);
  const convert = (s: DraftRow['steps'][number]): DraftStep => ({
    stage: s.stage,
    instruction: unpackText(s.instruction),
    screenshots: byOrder(s.screenshots).map((x) => ({ key: x.id, storage_path: x.storage_path, annotations: x.annotations })),
  });
  return {
    id: row.id, mapId: row.map_id, grenadeId: row.grenade_id, side: row.side, bombsite: row.bombsite, difficulty: row.difficulty,
    name: unpackText(row.name), description: unpackText(row.description), tip: unpackText(row.tip),
    startId: row.start_callout_id, landingId: row.landing_callout_id, targetId: row.target_callout_id,
    points: {
      levelId: row.start_level_id ?? row.landing_level_id,
      start: point(row.start_x, row.start_y),
      landing: point(row.landing_x, row.landing_y),
    },
    coverage: row.coverage.map((c) => ({ calloutId: c.callout_id, role: c.role })),
    steps: [
      ...mainStages.map((stage): DraftStep => {
        const found = steps.find((s) => s.stage === stage);
        return found ? convert(found) : { stage, instruction: emptyText(), screenshots: [] };
      }),
      ...steps.filter((s) => s.stage === 'extra').map(convert),
    ],
    throws: [...row.throws].sort((a, b) => a.position - b.position).map((t) => ({
      key: t.id, techniqueId: t.technique.id, techniqueSlug: t.technique.slug, timing: unpackText(t.release_timing),
      actions: [...t.actions]
        .sort((a, b) => a.beat - b.beat || a.sort_order - b.sort_order)
        .map((a) => ({ key: a.id, beat: a.beat, input: a.input, action: a.action })),
    })),
    videos: byOrder(row.videos).map((v) => ({
      key: v.id, url: v.original_url ?? '', title: v.title, creator: v.source.creator_name, start: v.start_seconds,
      embed: v.source.permission !== 'link_only',
    })),
  };
}
