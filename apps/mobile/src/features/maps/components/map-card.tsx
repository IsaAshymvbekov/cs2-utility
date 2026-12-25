import type { Lookup, MapSummary } from '@cs2/domain';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Ellipse, G } from 'react-native-svg';

import { lineupMediaUrl } from '@/features/lineups/media';
import { useText } from '@/i18n';
import { GrenadeIcon } from '@/ui/grenade-icon';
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
        <Contours seed={map.slug} />
      )}
      <Txt variant={compact ? 'heading' : 'title'} numberOfLines={1}>
        {map.name}
      </Txt>
      <Txt variant="small" tone="muted">
        {t('maps.lineups', { count: map.lineup_count })}
      </Txt>
      {!compact && (
        <View style={styles.icons}>
          {available.map((g) => (
            <GrenadeIcon key={g.id} slug={g.slug} size={18} tint={color.muted} />
          ))}
        </View>
      )}
    </Pressable>
  );
}

/** Stand-in for a missing preview: terrain-like rings, always the same for a given map. */
function Contours({ seed }: { seed: string }) {
  let hash = 7;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) % 9973;
  const cx = 150 + (hash % 130);
  const cy = 20 + (hash % 70);
  const tilt = hash % 180;
  const stretch = 0.45 + (hash % 40) / 100;
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 300 120" preserveAspectRatio="xMaxYMid slice">
      <G rotation={tilt} origin={`${cx}, ${cy}`}>
        {[14, 30, 48, 68, 90, 114].map((r, i) => (
          <Ellipse key={r} cx={cx + i * 3} cy={cy} rx={r} ry={r * stretch} stroke={color.line} strokeWidth={1.2} fill="none" />
        ))}
      </G>
    </Svg>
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
  pressed: { backgroundColor: color.raised },
  icons: { position: 'absolute', top: space.m, left: space.m, flexDirection: 'row', gap: space.s },
});
