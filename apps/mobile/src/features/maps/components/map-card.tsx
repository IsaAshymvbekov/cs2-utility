import type { Lookup, MapSummary } from '@cs2/domain';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { lineupMediaUrl } from '@/features/lineups/media';
import { useText } from '@/i18n';
import { GrenadeArt } from '@/ui/grenade-art';
import { MapScene } from '@/ui/map-art';
import { Txt } from '@/ui/text';
import { color, radius, space } from '@/ui/tokens';

export function openMap(slug: string) {
  router.push({ pathname: '/map/[slug]', params: { slug } });
}

type Props = { map: MapSummary; grenades?: Lookup[]; compact?: boolean };

export function MapCard({ map, grenades = [], compact }: Props) {
  const { t, l } = useText();
  const available = grenades.filter((g) => map.grenade_ids.includes(g.id));
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[map.name, t('maps.lineups', { count: map.lineup_count }), ...available.map((g) => l(g.name))].join(', ')}
      onPress={() => openMap(map.slug)}
      style={({ pressed }) => [styles.card, compact && styles.compact, pressed && styles.pressed]}
    >
      {map.preview_path ? (
        <Image source={lineupMediaUrl(map.preview_path)} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <View style={StyleSheet.absoluteFill}>
          <MapScene slug={map.slug} />
        </View>
      )}
      <Txt variant={compact ? 'heading' : 'title'} numberOfLines={1}>
        {map.name}
      </Txt>
      <Txt variant="small" style={styles.count}>
        {t('maps.lineups', { count: map.lineup_count })}
      </Txt>
      {!compact && (
        <View style={styles.icons}>
          {available.map((g) => (
            <GrenadeArt key={g.id} slug={g.slug} size={22} />
          ))}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 116,
    borderRadius: radius.card,
    backgroundColor: color.card,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: space.m,
  },
  compact: { width: 156, height: 88 },
  pressed: { opacity: 0.8 },
  count: { opacity: 0.85 },
  icons: { position: 'absolute', top: space.m, left: space.m, flexDirection: 'row', gap: 5 },
});
