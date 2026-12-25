import {
  bindingConflict, keyLabel, keyState, lineupVideo, annotation, toBeats, youtubeEmbedUrl, youtubeId, type ThrowAction,
} from '@cs2/domain';

let n = 0;
const act = (beat: number, input: ThrowAction['input'], action: ThrowAction['action'], sort_order = 0): ThrowAction => ({
  id: String(n++), beat, sort_order, input, action, delay_ms: null,
});

// Hold mouse; hold W with jump; release mouse; release W. Deliberately out of order.
const actions = [
  act(4, 'forward', 'release'),
  act(2, 'jump', 'press', 1),
  act(1, 'primary_attack', 'hold'),
  act(3, 'primary_attack', 'release'),
  act(2, 'forward', 'hold', 0),
];

test('actions are grouped into ordered beats; same beat means together', () => {
  const beats = toBeats(actions);
  expect(beats.map((b) => b.actions.map((a) => a.input))).toEqual([
    ['primary_attack'], ['forward', 'jump'], ['primary_attack'], ['forward'],
  ]);
});

test('held keys stay down until released, pressed keys do not', () => {
  const beats = toBeats(actions);
  const track = (beat: number, item: number) =>
    [null, 0, 1, 2, 3].map((now) => keyState(beats, beat, beats[beat]!.actions[item]!, now));
  expect(track(0, 0)).toEqual(['idle', 'down', 'down', 'idle', 'idle']);
  expect(track(1, 0)).toEqual(['idle', 'idle', 'down', 'down', 'idle']);
  expect(track(1, 1)).toEqual(['idle', 'idle', 'down', 'idle', 'idle']);
  expect(track(2, 0)).toEqual(['idle', 'idle', 'idle', 'released', 'idle']);
});

test('custom keys replace defaults and conflicts are found', () => {
  expect(keyLabel('jump', {})).toBe('Space');
  expect(keyLabel('jump', { jump: 'Mwheel' })).toBe('Mwheel');
  expect(bindingConflict('jump', 'w', {})).toBe('forward');
  expect(bindingConflict('jump', 'Space', {})).toBeUndefined();
});

test('YouTube links are recognised and look-alikes are not', () => {
  for (const url of ['https://www.youtube.com/watch?v=abcdefghijk&t=3', 'https://youtu.be/abcdefghijk?si=x', 'https://youtube.com/shorts/abcdefghijk'])
    expect(youtubeId(url)).toBe('abcdefghijk');
  for (const url of ['https://youtube.com.evil.com/watch?v=abcdefghijk', 'http://youtu.be/abcdefghijk', 'https://example.com/?u=https://youtu.be/abcdefghijk'])
    expect(youtubeId(url)).toBeNull();
  expect(youtubeEmbedUrl('abcdefghijk', 12)).toContain('start=12');
});

test('unsafe video links and out-of-range marks are rejected', () => {
  const video = {
    id: '00000000-0000-4000-8000-000000000001', title: 'T', storage_path: null, start_seconds: 0, sort_order: 0,
    source: { platform: 'other', creator_name: 'C', permission: 'link_only' },
  };
  expect(lineupVideo.safeParse({ ...video, original_url: 'https://example.com/a' }).success).toBe(true);
  expect(lineupVideo.safeParse({ ...video, original_url: 'javascript:alert(1)' }).success).toBe(false);
  expect(annotation.safeParse({ type: 'crosshair', x: 1.2, y: 0 }).success).toBe(false);
});
