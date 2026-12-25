import { cluster, clusterSide, matchesFilters, placeLineups, type MapCallout, type MapLineup } from '@cs2/domain';

const base: MapLineup = {
  id: 'a', name: { en: 'A' }, side: 't', bombsite: 'a', difficulty: 'easy', grenade_id: 'g', verification: 'pending',
  start_callout_id: 'spawn', landing_callout_id: 'window', start_x: null, start_y: null, landing_x: null, landing_y: null,
};
const callouts: MapCallout[] = [
  { id: 'spawn', slug: 't-spawn', name: { en: 'Spawn' }, center: [{ level_id: 'L', x: 0.9, y: 0.4 }] },
  { id: 'window', slug: 'window', name: { en: 'Window' }, center: [{ level_id: 'L', x: 0.37, y: 0.45 }] },
  { id: 'other', slug: 'other', name: { en: 'Other' }, center: [] },
];

test('exact markers win over callout centres, and lineups without a place are left out', () => {
  const placed = placeLineups(
    [base, { ...base, id: 'b', landing_x: 0.1, landing_y: 0.2 }, { ...base, id: 'c', landing_callout_id: 'other' }, { ...base, id: 'd', start_callout_id: null }],
    callouts, 'L',
  );
  expect(placed.map((p) => [p.lineup.id, p.landing.x, p.start?.x])).toEqual([['a', 0.37, 0.9], ['b', 0.1, 0.9], ['d', 0.37, undefined]]);
});

test('close points share one marker coloured by side', () => {
  const placed = placeLineups(
    [base, { ...base, id: 'b', side: 'ct' }, { ...base, id: 'c', landing_x: 0.8, landing_y: 0.8 }], callouts, 'L',
  );
  const clusters = cluster(placed, 'landing');
  expect(clusters.map((c) => [c.items.length, clusterSide(c)])).toEqual([[2, 'both'], [1, 't']]);
});

test('device filters follow the server rules', () => {
  expect(matchesFilters(base, {})).toBe(true);
  expect(matchesFilters(base, { grenadeId: 'g', side: 't', bombsite: 'a', difficulty: 'easy' })).toBe(true);
  expect(matchesFilters(base, { side: 'ct' })).toBe(false);
  expect(matchesFilters(base, { verifiedOnly: true })).toBe(false);
});
