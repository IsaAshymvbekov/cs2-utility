import {
  describeMovement, draftRow, emptyDraft, fromRow, presetActions, publishProblems, renumber, saveProblems, toggleTogether, toPayload, type Draft,
} from '@cs2/domain';

let n = 0;
const uuid = () => `00000000-0000-4000-8000-${String((n += 1)).padStart(12, '0')}`;

function complete(): Draft {
  const place = uuid();
  const d = emptyDraft(uuid(), uuid(), uuid());
  return {
    ...d,
    name: { ru: 'Смок', en: '' },
    startId: place, landingId: place, targetId: place,
    coverage: [{ calloutId: place, role: 'primary' }],
    steps: d.steps.map((s) => ({ ...s, instruction: { ru: 'Шаг', en: 'Step' } })),
    throws: [{ key: uuid(), techniqueId: uuid(), techniqueSlug: 'w-jump-throw', timing: { ru: '', en: '' }, actions: presetActions('w-jump-throw', uuid) }],
  };
}

test('a new draft lists what is missing, a complete one is ready', () => {
  expect(saveProblems(emptyDraft('a', 'b', 'c'))).toEqual(['name']);
  expect(publishProblems(emptyDraft('a', 'b', 'c'))).toEqual(
    expect.arrayContaining(['name', 'start', 'landing', 'target', 'coverage', 'throw', 'instruction']),
  );
  expect(publishProblems(complete())).toEqual([]);
});

test('actions can be joined into one moment and split again', () => {
  const beats = (a: { beat: number }[]) => a.map((x) => x.beat);
  const actions = presetActions('crouch-jump-throw', uuid);
  expect(beats(actions)).toEqual([1, 2, 3, 4, 5]);
  const joined = toggleTogether(actions, 2);
  expect(beats(joined)).toEqual([1, 2, 2, 3, 4]);
  expect(beats(toggleTogether(joined, 2))).toEqual([1, 2, 3, 4, 5]);
  expect(beats(renumber(joined.slice(1)))).toEqual([1, 1, 2, 3]);
});

test('movement follows from the keys', () => {
  expect(describeMovement(presetActions('w-jump-throw', uuid))).toEqual({ movement: 'run', direction: 'forward' });
  expect(describeMovement(presetActions('walk-throw', uuid))).toEqual({ movement: 'walk', direction: 'forward' });
  expect(describeMovement(presetActions('jump-throw', uuid))).toEqual({ movement: 'none', direction: null });
  expect(describeMovement([{ input: 'back' }, { input: 'left' }])).toEqual({ movement: 'run', direction: 'back_left' });
});

test('empty texts are not sent, and one language is enough', () => {
  const payload = toPayload(complete());
  expect(payload.name).toEqual({ ru: 'Смок' });
  expect(payload.tip).toBeNull();
  expect(toPayload(emptyDraft('a', 'b', 'c')).steps).toEqual([]);
});

test('an unfinished lineup from the database opens with all four stages', () => {
  const row = draftRow.parse({
    id: uuid(), map_id: uuid(), grenade_id: uuid(), side: 't', bombsite: null, difficulty: 'medium', name: { ru: 'Смок' },
    description: null, tip: null, status: 'draft', verification: 'pending', verified_game_build: null,
    start_callout_id: null, landing_callout_id: null, target_callout_id: null, start_level_id: null, landing_level_id: null,
    start_x: 0.9, start_y: 0.4, landing_x: null, landing_y: null, coverage: [], throws: [], videos: [],
    steps: [{ stage: 'result', position: 1, instruction: { en: 'Done' }, screenshots: [] }],
  });
  const draft = fromRow(row);
  expect(draft.points).toEqual({ levelId: null, start: { x: 0.9, y: 0.4 }, landing: null });
  expect(draft.steps.map((s) => [s.stage, s.instruction.en])).toEqual([['start_position', ''], ['crosshair', ''], ['throw', ''], ['result', 'Done']]);
});
