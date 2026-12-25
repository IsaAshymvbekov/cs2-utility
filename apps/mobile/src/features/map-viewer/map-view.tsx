import { cluster, clusterSide, type Cluster, type MapCallout, type MapLevel, type PlacedLineup, type Point } from '@cs2/domain';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { lineupMediaUrl } from '@/features/lineups/media';
import { useText } from '@/i18n';
import { Chip } from '@/ui/controls';
import { SideEmblem } from '@/ui/side-emblem';
import { Txt } from '@/ui/text';
import { color, radius, space, touch } from '@/ui/tokens';

const MAX_ZOOM = 4;
const openLineup = (id: string) => router.push({ pathname: '/lineup/[id]', params: { id } });

type Props = { level: MapLevel & { radar_path: string }; callouts: MapCallout[]; items: PlacedLineup[] };

/**
 * First choose where the grenade lands, then where to throw it from.
 * One finger scrolls the page until the map is zoomed in; after that it moves the map.
 */
export function MapView({ level, callouts, items }: Props) {
  const { t, l } = useText();
  const [size, setSize] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [labels, setLabels] = useState(false);
  const [landingKey, setLandingKey] = useState<string | null>(null);
  const [startKey, setStartKey] = useState<string | null>(null);

  const landings = useMemo(() => cluster(items, 'landing'), [items]);
  // A filter can remove the chosen point; then the choice simply no longer applies.
  const landing = landings.find((c) => c.key === landingKey);
  const starts = useMemo(() => (landing ? cluster(landing.items, 'start') : []), [landing]);
  const start = starts.find((c) => c.key === startKey);
  const listed = start?.items ?? landing?.items ?? [];

  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const from = useSharedValue({ scale: 1, x: 0, y: 0 });

  function clamp(value: number, zoom: number) {
    'worklet';
    const limit = (size * (zoom - 1)) / 2;
    return Math.min(limit, Math.max(-limit, value));
  }
  function zoomTo(next: number) {
    const zoom = Math.min(MAX_ZOOM, Math.max(1, next));
    scale.set(withTiming(zoom));
    x.set(withTiming(clamp(x.get(), zoom)));
    y.set(withTiming(clamp(y.get(), zoom)));
    setZoomed(zoom > 1);
  }

  const remember = () => {
    'worklet';
    from.set({ scale: scale.get(), x: x.get(), y: y.get() });
  };
  const pinch = Gesture.Pinch()
    .onStart(remember)
    .onUpdate((e) => {
      const zoom = Math.min(MAX_ZOOM, Math.max(1, from.get().scale * e.scale));
      scale.set(zoom);
      x.set(clamp(from.get().x, zoom));
      y.set(clamp(from.get().y, zoom));
    })
    .onEnd(() => scheduleOnRN(setZoomed, scale.get() > 1.02));
  const pan = Gesture.Pan()
    .enabled(zoomed)
    .minDistance(6)
    .onStart(remember)
    .onUpdate((e) => {
      x.set(clamp(from.get().x + e.translationX, scale.get()));
      y.set(clamp(from.get().y + e.translationY, scale.get()));
    });
  const plane = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  function choose(next: string | null) {
    setLandingKey(next === landingKey ? null : next);
    setStartKey(null);
  }

  const calloutName = (c: Cluster, field: 'landing_callout_id' | 'start_callout_id') => {
    const callout = callouts.find((k) => k.id === c.items[0]?.lineup[field]);
    return callout ? l(callout.name) : t('mapView.point');
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.frame} onLayout={(e) => setSize(e.nativeEvent.layout.width)}>
        <GestureDetector gesture={Gesture.Simultaneous(pinch, pan)} touchAction={zoomed ? 'none' : 'pan-y'}>
          <Animated.View style={[StyleSheet.absoluteFill, plane]}>
            <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => choose(null)}>
              <Image source={lineupMediaUrl(level.radar_path)} style={StyleSheet.absoluteFill} contentFit="contain" />
            </Pressable>

            {landing && (
              <Svg style={[StyleSheet.absoluteFill, styles.passive]} viewBox="0 0 1 1">
                {starts.map((s) => (
                  <Line
                    key={s.key}
                    x1={s.at.x} y1={s.at.y} x2={landing.at.x} y2={landing.at.y}
                    stroke={color.accent}
                    strokeOpacity={!start || start.key === s.key ? 1 : 0.3}
                    strokeWidth={0.0045}
                    strokeDasharray="0.018 0.012"
                  />
                ))}
              </Svg>
            )}

            {callouts.map((c) => {
              const at = c.center.find((p) => p.level_id === level.id);
              const spawn = c.slug === 't-spawn' ? 't' : c.slug === 'ct-spawn' ? 'ct' : null;
              if (!at || (!labels && !spawn)) return null;
              return (
                <Pin key={c.id} at={at} size={size} scale={scale} passive>
                  {labels ? (
                    <View style={styles.label}>
                      <Txt variant="tag" maxFontSizeMultiplier={1.2}>{l(c.name)}</Txt>
                    </View>
                  ) : (
                    spawn && <SideEmblem side={spawn} size={26} />
                  )}
                </Pin>
              );
            })}

            {(landing ? [landing] : landings).map((c) => (
              <Pin key={c.key} at={c.at} size={size} scale={scale}>
                <Marker
                  cluster={c}
                  selected={c.key === landingKey}
                  label={t('mapView.landing', { name: calloutName(c, 'landing_callout_id'), count: c.items.length })}
                  onPress={() => choose(c.key)}
                />
              </Pin>
            ))}
            {starts.map((s) => (
              <Pin key={s.key} at={s.at} size={size} scale={scale}>
                <StartDot
                  count={s.items.length}
                  selected={s.key === startKey}
                  label={t('mapView.start', { name: calloutName(s, 'start_callout_id'), count: s.items.length })}
                  onPress={() => {
                    const only = s.items.length === 1 ? s.items[0] : undefined;
                    if (only) openLineup(only.lineup.id);
                    else setStartKey(s.key === startKey ? null : s.key);
                  }}
                />
              </Pin>
            ))}
          </Animated.View>
        </GestureDetector>

        <View style={styles.zoom}>
          <ZoomButton icon="remove" label={t('photo.zoomOut')} onPress={() => zoomTo(scale.get() / 1.6)} />
          <ZoomButton icon="add" label={t('photo.zoomIn')} onPress={() => zoomTo(scale.get() * 1.6)} />
        </View>
      </View>

      <View style={styles.under}>
        <Txt variant="small" tone="muted" style={styles.hint}>
          {landing ? t('mapView.chooseStart') : t('mapView.chooseLanding')}
        </Txt>
        <Chip label={t('mapView.labels')} selected={labels} onPress={() => setLabels(!labels)} />
      </View>

      {landing && (
        <View style={styles.panel} accessibilityLiveRegion="polite">
          <View style={styles.panelHead}>
            <Txt variant="heading" style={styles.hint}>
              {start ? calloutName(start, 'start_callout_id') : calloutName(landing, 'landing_callout_id')}
            </Txt>
            <Chip label={t('photo.close')} selected={false} onPress={() => choose(null)} />
          </View>
          {listed.map(({ lineup }) => {
            const place = callouts.find((c) => c.id === lineup.start_callout_id);
            return (
              <Pressable
                key={lineup.id}
                accessibilityRole="link"
                onPress={() => openLineup(lineup.id)}
                style={({ pressed }) => [styles.choice, pressed && styles.pressed]}
              >
                <SideEmblem side={lineup.side} size={26} />
                <View style={styles.hint}>
                  <Txt variant="strong">{l(lineup.name)}</Txt>
                  {place && <Txt variant="small" tone="muted">{`${t('lineup.from')}: ${l(place.name)}`}</Txt>}
                </View>
                {lineup.verification === 'verified' && <Ionicons name="checkmark-circle" size={18} color={color.verified} />}
                <Ionicons name="chevron-forward" size={18} color={color.muted} />
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

type PinProps = { at: Point; size: number; scale: SharedValue<number>; passive?: boolean; children: React.ReactNode };

/** Holds something at a point of the map and keeps it the same size while the map zooms. */
function Pin({ at, size, scale, passive, children }: PinProps) {
  const steady = useAnimatedStyle(() => ({ transform: [{ scale: 1 / scale.get() }] }));
  return (
    <View style={[styles.pin, { left: at.x * size, top: at.y * size, pointerEvents: passive ? 'none' : 'box-none' }]}>
      <Animated.View style={[styles.pinBox, { pointerEvents: passive ? 'none' : 'box-none' }, steady]}>{children}</Animated.View>
    </View>
  );
}

type MarkerProps = { cluster: Cluster; selected: boolean; label: string; onPress: () => void };

const tints = { t: color.t, ct: color.ct, both: '#D9DCE0' } as const;

function Marker({ cluster: c, selected, label, onPress }: MarkerProps) {
  const demo = c.items.every((i) => i.lineup.verification === 'demo');
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress} hitSlop={8}>
      <View
        style={[
          styles.marker,
          { backgroundColor: tints[clusterSide(c)] },
          demo && styles.demo,
          selected && styles.markerOn,
        ]}
      >
        <Txt variant="tag" tone={demo ? 'text' : 'onAccent'} maxFontSizeMultiplier={1}>
          {c.items.length}
        </Txt>
      </View>
    </Pressable>
  );
}

type StartProps = { count: number; selected: boolean; label: string; onPress: () => void };

function StartDot({ count, selected, label, onPress }: StartProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress} hitSlop={10}>
      <View style={[styles.start, selected && styles.markerOn]}>
        {count > 1 ? (
          <Txt variant="tag" tone="onAccent" maxFontSizeMultiplier={1}>{count}</Txt>
        ) : (
          <Ionicons name="play" size={11} color={color.onAccent} />
        )}
      </View>
    </Pressable>
  );
}

function ZoomButton({ icon, label, onPress }: { icon: 'add' | 'remove'; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.zoomButton}>
      <Ionicons name={icon} size={22} color={color.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.m },
  frame: { width: '100%', aspectRatio: 1, borderRadius: radius.card, overflow: 'hidden', backgroundColor: color.card },
  passive: { pointerEvents: 'none' },
  pin: { position: 'absolute', width: 0, height: 0, alignItems: 'center', justifyContent: 'center' },
  pinBox: { position: 'absolute', width: 120, height: 48, alignItems: 'center', justifyContent: 'center' },
  label: { backgroundColor: color.scrim, borderRadius: 4, paddingHorizontal: 5 },
  marker: {
    minWidth: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: color.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demo: { backgroundColor: color.raised, borderColor: color.muted, borderStyle: 'dashed' },
  markerOn: { borderColor: color.text, borderStyle: 'solid' },
  start: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: color.bg,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoom: { position: 'absolute', left: space.s, bottom: space.s, flexDirection: 'row', gap: space.s },
  zoomButton: {
    width: touch - 4,
    height: touch - 4,
    borderRadius: radius.card,
    backgroundColor: color.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  under: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  hint: { flex: 1 },
  panel: { gap: space.s, padding: space.m, borderRadius: radius.card, backgroundColor: color.card },
  panelHead: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    minHeight: 56,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    borderRadius: radius.card,
    backgroundColor: color.raised,
  },
  pressed: { opacity: 0.7 },
});
