import { localize, lineupSummary, mainTechnique, nextCursor, pushRecent, toSearchArgs, type LineupSummary } from '@cs2/domain';

import en from '@/i18n/en.json';
import ru from '@/i18n/ru.json';

const row = (n: number): LineupSummary => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  name: { en: `Row ${n}` },
  side: 't',
  bombsite: null,
  difficulty: 'easy',
  verification: 'demo',
  published_at: `2026-01-01T00:00:00.123456+00:00`,
  map: { slug: 'm', name: 'M' },
  grenade: { slug: 'smoke', name: { en: 'Smoke' } },
  pictures: [],
  throws: [
    { position: 2, technique: { slug: 'crouch-throw', name: { en: 'Crouch' } } },
    { position: 1, technique: { slug: 'left-click', name: { en: 'Left click' } } },
  ],
});

test('search arguments leave out unset and blank filters', () => {
  expect(toSearchArgs({ query: '   ', side: undefined })).toEqual({ p_limit: 20 });
  expect(toSearchArgs({ query: ' smoke ', side: 'ct', verifiedOnly: true })).toEqual({
    p_query: 'smoke',
    p_side: 'ct',
    p_verified_only: true,
    p_limit: 20,
  });
});

test('a full page has a next cursor with the timestamp untouched, a short page has none', () => {
  expect(nextCursor([row(1), row(2)], 2)).toEqual({ publishedAt: row(2).published_at, id: row(2).id });
  expect(nextCursor([row(1)], 2)).toBeUndefined();
  expect(nextCursor([], 2)).toBeUndefined();
});

test('recent items move to the front without duplicates and are capped', () => {
  expect(pushRecent(['a', 'b', 'c'], 'c')).toEqual(['c', 'a', 'b']);
  expect(pushRecent(['a', 'b'], 'c', 2)).toEqual(['c', 'a']);
});

test('missing or blank Russian text falls back to English', () => {
  expect(localize({ en: 'Smoke', ru: 'Смок' }, 'ru')).toBe('Смок');
  expect(localize({ en: 'Smoke', ru: ' ' }, 'ru')).toBe('Smoke');
  expect(localize({ en: 'Smoke' }, 'ru')).toBe('Smoke');
});

test('lists show the main throw even when an alternative comes first', () => {
  expect(mainTechnique(row(1))?.en).toBe('Left click');
});

test('a malformed row is rejected instead of reaching the screen', () => {
  expect(lineupSummary.safeParse(row(1)).success).toBe(true);
  expect(lineupSummary.safeParse({ ...row(1), verification: 'trusted' }).success).toBe(false);
});

test('Russian and English have the same keys and placeholders', () => {
  const flat = (o: object, prefix = ''): Record<string, string> =>
    Object.assign(
      {},
      ...Object.entries(o).map(([k, v]) => (typeof v === 'string' ? { [prefix + k]: v } : flat(v, `${prefix}${k}.`))),
    );
  const a = flat(en);
  const b = flat(ru);
  expect(Object.keys(b).sort()).toEqual(Object.keys(a).sort());
  const holes = (s = '') => (s.match(/{{\w+}}/g) ?? []).sort();
  for (const key of Object.keys(a)) expect([key, holes(b[key])]).toEqual([key, holes(a[key])]);
});

test('every fixed text key used in the code exists', () => {
  const { readdirSync, readFileSync } = jest.requireActual<typeof import('fs')>('fs');
  const lookUp = (key: string) => key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], en);
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'));
  const keys = files.flatMap((f) => [...readFileSync(`src/${f}`, 'utf8').matchAll(/\bt\('([^']+)'/g)].map((m) => m[1] ?? ''));
  expect(keys.length).toBeGreaterThan(50);
  expect(keys.filter((key) => typeof lookUp(key) !== 'string')).toEqual([]);
});
