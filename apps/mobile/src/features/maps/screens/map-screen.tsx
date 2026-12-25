import type { LineupFilters } from '@cs2/domain';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { FilterBar } from '@/features/lineups/components/filter-bar';
import { LineupResults } from '@/features/lineups/components/lineup-results';
import { Loaded } from '@/features/state';
import { useText } from '@/i18n';
import { useDevice } from '@/lib/device-store';
import { Notice, page } from '@/ui/layout';
import { Txt } from '@/ui/text';
import { space } from '@/ui/tokens';

import { useMaps } from '../api';

/** List view of one map. The interactive radar joins it in Phase 4. */
export function MapScreen({ slug }: { slug: string }) {
  const { t } = useText();
  const maps = useMaps();
  const [filters, setFilters] = useState<LineupFilters>({});
  const viewed = useDevice((s) => s.viewedMap);
  const exists = maps.data?.some((m) => m.slug === slug);
  useEffect(() => {
    if (exists) viewed(slug);
  }, [exists, slug, viewed]);

  return (
    <View style={page.fill}>
      <Loaded query={maps}>
        {(all) => {
          const map = all.find((m) => m.slug === slug);
          if (!map) {
            return (
              <View style={page.content}>
                <Notice title={t('maps.none')} />
              </View>
            );
          }
          return (
            <LineupResults
              filters={{ ...filters, mapId: map.id }}
              showMap={false}
              header={
                <View style={{ gap: space.m }}>
                  <View>
                    <Txt variant="display">{map.name}</Txt>
                    <Txt tone="muted">{t('maps.lineups', { count: map.lineup_count })}</Txt>
                  </View>
                  <FilterBar filters={filters} onChange={setFilters} />
                </View>
              }
              empty={
                <Notice
                  title={t('map.empty')}
                  hint={map.lineup_count > 0 ? t('map.emptyHint') : undefined}
                  action={map.lineup_count > 0 ? { label: t('search.clear'), onPress: () => setFilters({}) } : undefined}
                />
              }
            />
          );
        }}
      </Loaded>
    </View>
  );
}
