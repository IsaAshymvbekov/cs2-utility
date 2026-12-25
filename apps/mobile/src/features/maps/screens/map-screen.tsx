import { matchesFilters, placeLineups, type LineupFilters, type MapSummary } from '@cs2/domain';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { LineupPicker } from '@/features/lineups/components/lineup-picker';
import { LineupResults } from '@/features/lineups/components/lineup-results';
import { useMapLineups, useMapPlan } from '@/features/map-viewer/api';
import { MapView } from '@/features/map-viewer/map-view';
import { Loaded } from '@/features/state';
import { useText } from '@/i18n';
import { useDevice } from '@/lib/device-store';
import { Notice, page } from '@/ui/layout';
import { MapBadge } from '@/ui/map-art';
import { Txt } from '@/ui/text';
import { space } from '@/ui/tokens';

import { useMaps } from '../api';

export function MapScreen({ slug }: { slug: string }) {
  const { t } = useText();
  const maps = useMaps();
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
          return map ? (
            <OneMap map={map} />
          ) : (
            <View style={page.content}>
              <Notice title={t('maps.none')} />
            </View>
          );
        }}
      </Loaded>
    </View>
  );
}

/** Choose by picture and on the plan; the same choice is also a list below. */
function OneMap({ map }: { map: MapSummary }) {
  const { t } = useText();
  const [filters, setFilters] = useState<LineupFilters>({});
  const plan = useMapPlan(map.id);
  const lineups = useMapLineups(map.id);

  const level = plan.data?.levels.find((x) => x.radar_path !== null);
  const items = useMemo(
    () =>
      level && plan.data && lineups.data
        ? placeLineups(lineups.data.filter((x) => matchesFilters(x, filters)), plan.data.callouts, level.id)
        : [],
    [level, plan.data, lineups.data, filters],
  );
  // Counts follow every filter except the grenade itself, so each tile says what choosing it would show.
  const counts = useMemo(() => {
    if (!lineups.data) return undefined;
    const result = new Map<string, number>();
    for (const x of lineups.data) {
      if (matchesFilters(x, { ...filters, grenadeId: undefined })) result.set(x.grenade_id, (result.get(x.grenade_id) ?? 0) + 1);
    }
    return result;
  }, [lineups.data, filters]);

  return (
    <LineupResults
      filters={{ ...filters, mapId: map.id }}
      showMap={false}
      header={
        <View style={{ gap: space.l }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
            <MapBadge slug={map.slug} size={52} />
            <View style={{ flex: 1 }}>
              <Txt variant="display">{map.name}</Txt>
              <Txt tone="muted">{t('maps.lineups', { count: map.lineup_count })}</Txt>
            </View>
          </View>
          <LineupPicker filters={filters} onChange={setFilters} counts={counts} />
          {level?.radar_path && plan.data ? (
            <MapView level={{ ...level, radar_path: level.radar_path }} callouts={plan.data.callouts} items={items} />
          ) : (
            plan.data && <Txt variant="small" tone="muted">{t('mapView.noPlan')}</Txt>
          )}
          <Txt variant="heading">{t('mapView.list')}</Txt>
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
}
