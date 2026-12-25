import type { LineupSummary, MapSummary } from '@cs2/domain';
import type { UseQueryResult } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNewLineups, usePopularLineups, useRecommendedLineups } from '@/features/lineups/api';
import { LineupList } from '@/features/lineups/components/lineup-row';
import { useGrenades, useMaps } from '@/features/maps/api';
import { MapCard } from '@/features/maps/components/map-card';
import { LanguageSwitch } from '@/features/settings/language-switch';
import { Loaded } from '@/features/state';
import { useText } from '@/i18n';
import { useDevice } from '@/lib/device-store';
import { ChipRow } from '@/ui/controls';
import { GrenadeIcon } from '@/ui/grenade-icon';
import { page, Section } from '@/ui/layout';
import { Txt } from '@/ui/text';
import { color, radius, space } from '@/ui/tokens';

export function HomeScreen() {
  const { t, l } = useText();
  const insets = useSafeAreaInsets();
  const maps = useMaps();
  const grenades = useGrenades();
  const recentSlugs = useDevice((s) => s.recentMapSlugs);
  const seenIds = useDevice((s) => s.recentLineupIds);

  const recent = recentSlugs.flatMap((slug) => maps.data?.find((m) => m.slug === slug) ?? []);
  const [last, ...earlier] = recent;
  const recommended = useRecommendedLineups(last?.id);

  return (
    <ScrollView style={page.fill} contentContainerStyle={[page.content, { paddingTop: insets.top + space.l }]}>
      <View style={styles.top}>
        <Txt variant="display" style={styles.title}>{last ? t('home.continue') : t('home.pickMap')}</Txt>
        <LanguageSwitch />
      </View>
      <Loaded query={maps}>
        {(all) => (
          <>
            {last ? (
              <View style={styles.block}>
                <MapCard map={last} grenades={grenades.data} />
              </View>
            ) : (
              <View style={styles.block}>
                <Txt tone="muted">{t('home.pickMapHint')}</Txt>
                <ChipRow>
                  {startingMaps(all).map((m) => (
                    <MapCard key={m.id} map={m} compact />
                  ))}
                </ChipRow>
              </View>
            )}

            <Section title={t('home.grenades')}>
              <View style={styles.grenades}>
                {grenades.data?.map((g) => (
                  <Pressable
                    key={g.id}
                    accessibilityRole="link"
                    onPress={() => router.navigate({ pathname: '/search', params: { grenade: g.id } })}
                    style={({ pressed }) => [styles.grenade, pressed && styles.pressed]}
                  >
                    <GrenadeIcon slug={g.slug} size={26} />
                    <Txt variant="strong">{l(g.name)}</Txt>
                  </Pressable>
                ))}
              </View>
            </Section>

            {earlier.length > 0 && (
              <Section title={t('home.recentMaps')}>
                <ChipRow>
                  {earlier.map((m) => (
                    <MapCard key={m.id} map={m} compact />
                  ))}
                </ChipRow>
              </Section>
            )}
          </>
        )}
      </Loaded>
      {maps.data && <Lineups title={t('home.recommended')} query={recommended} exclude={seenIds} />}
      {maps.data && <Feeds />}
    </ScrollView>
  );
}

/** Active pool, with maps that already have lineups first. */
function startingMaps(maps: MapSummary[]): MapSummary[] {
  const active = maps.filter((m) => m.is_active_duty);
  return [...active.filter((m) => m.lineup_count > 0), ...active.filter((m) => m.lineup_count === 0)];
}

function Feeds() {
  const { t } = useText();
  const popular = usePopularLineups();
  const recent = useNewLineups();
  return (
    <>
      <Lineups title={t('home.popular')} query={popular} />
      <Lineups title={t('home.new')} query={recent} />
    </>
  );
}

/** Hidden while there is nothing to show, so Home never has empty headings. */
function Lineups({ title, query, exclude = [] }: { title: string; query: UseQueryResult<LineupSummary[]>; exclude?: string[] }) {
  const rows = query.data?.filter((row) => !exclude.includes(row.id)).slice(0, 5) ?? [];
  if (rows.length === 0) return null;
  return (
    <Section title={title}>
      <LineupList lineups={rows} />
    </Section>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: -space.m },
  title: { flex: 1 },
  block: { gap: space.m },
  grenades: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  grenade: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 84,
    gap: space.s,
    padding: space.m,
    borderRadius: radius.card,
    backgroundColor: color.card,
  },
  pressed: { backgroundColor: color.raised },
});
