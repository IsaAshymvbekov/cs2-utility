import type { Draft, Point } from '@cs2/domain';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { lineupMediaUrl } from '@/features/lineups/media';
import { useMapPlan } from '@/features/map-viewer/api';
import { useText } from '@/i18n';
import { Chip } from '@/ui/controls';
import { tapPoint } from '@/ui/tap-point';
import { Txt } from '@/ui/text';
import { color, radius, space } from '@/ui/tokens';

type Which = 'start' | 'landing';
type Props = { draft: Draft; onChange: (points: Draft['points']) => void };

/** Exact points on the plan. Without them the middle of the chosen callout is used. */
export function PointPicker({ draft, onChange }: Props) {
  const { t } = useText();
  const plan = useMapPlan(draft.mapId);
  const [which, setWhich] = useState<Which>('start');
  const [size, setSize] = useState({ width: 1, height: 1 });

  const level = plan.data?.levels.find((x) => x.radar_path !== null);
  if (!level?.radar_path) return null;

  const center = (id: string | null) =>
    plan.data?.callouts.find((c) => c.id === id)?.center.find((p) => p.level_id === level.id) ?? null;
  const exact = draft.points;
  const start: Point | null = exact.start ?? center(draft.startId);
  const landing: Point | null = exact.landing ?? center(draft.landingId);
  const put = (point: Point | null) => onChange({ ...exact, levelId: level.id, [which]: point });

  return (
    <View style={styles.wrap}>
      <View>
        <Txt variant="strong">{t('editor.points')}</Txt>
        <Txt variant="small" tone="muted">{t('editor.pointsHint')}</Txt>
      </View>
      <View style={styles.row}>
        {(['start', 'landing'] as const).map((value) => (
          <Chip key={value} label={t(`editor.point.${value}`)} selected={which === value} onPress={() => setWhich(value)} />
        ))}
        {exact[which] && <Chip label={t('editor.clearPoint')} selected={false} onPress={() => put(null)} />}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('editor.placePoint', { name: t(`editor.point.${which}`) })}
        onLayout={(e) => setSize(e.nativeEvent.layout)}
        onPress={(e) => {
          const point = tapPoint(e, size);
          if (point) put(point);
        }}
        style={styles.map}
      >
        <View style={[StyleSheet.absoluteFill, styles.passive]}>
          <Image source={lineupMediaUrl(level.radar_path)} style={StyleSheet.absoluteFill} contentFit="contain" />
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100">
            {start && landing && (
              <Line
                x1={start.x * 100} y1={start.y * 100} x2={landing.x * 100} y2={landing.y * 100}
                stroke={color.accent} strokeWidth={0.6} strokeDasharray="1.8 1.2"
              />
            )}
            {/* A hollow mark is the callout's middle, a filled one is an exact point. */}
            {start && <Mark at={start} tint={color.accent} solid={exact.start !== null} />}
            {landing && <Mark at={landing} tint={color.text} solid={exact.landing !== null} />}
          </Svg>
        </View>
      </Pressable>
    </View>
  );
}

function Mark({ at, tint, solid }: { at: Point; tint: string; solid: boolean }) {
  return (
    <Circle
      cx={at.x * 100} cy={at.y * 100} r={2.2}
      fill={solid ? tint : color.bg} stroke={solid ? color.bg : tint} strokeWidth={0.7}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.m },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  map: { width: '100%', aspectRatio: 1, borderRadius: radius.card, overflow: 'hidden', backgroundColor: color.bg },
  passive: { pointerEvents: 'none' },
});
