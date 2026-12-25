import type { Screenshot } from '@cs2/domain';
import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useText } from '@/i18n';
import { Txt } from '@/ui/text';
import { color, space, touch } from '@/ui/tokens';

import { StageImage } from './stage-image';

const MAX_ZOOM = 5;

export type Photo = { shot: Screenshot; title: string };

type Props = { photos: Photo[]; index: number | null; onIndex: (index: number) => void; onClose: () => void };

/** Full screen: pinch or double-tap to zoom, drag to look around, swipe for the next picture. */
export function PhotoViewer({ photos, index, onIndex, onClose }: Props) {
  const photo = index === null ? undefined : photos[index];
  return (
    <Modal visible={photo !== undefined} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={styles.root}>
        {photo && index !== null && (
          <Viewer key={photo.shot.id} photo={photo} index={index} count={photos.length} onIndex={onIndex} onClose={onClose} />
        )}
      </GestureHandlerRootView>
    </Modal>
  );
}

type ViewerProps = { photo: Photo; index: number; count: number; onIndex: (index: number) => void; onClose: () => void };

function Viewer({ photo, index, count, onIndex, onClose }: ViewerProps) {
  const { t, l } = useText();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const imageWidth = Math.min(width, (height * 16) / 9);
  const imageHeight = (imageWidth * 9) / 16;

  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const start = useSharedValue({ scale: 1, x: 0, y: 0 });

  function reset() {
    'worklet';
    scale.set(withTiming(1));
    x.set(withTiming(0));
    y.set(withTiming(0));
  }
  /** Keeps the picture from being dragged off the screen. */
  function clamp(value: number, size: number, screen: number, zoom: number) {
    'worklet';
    const limit = Math.max(0, (size * zoom - screen) / 2);
    return Math.min(limit, Math.max(-limit, value));
  }
  const go = (step: number) => {
    const next = index + step;
    if (next >= 0 && next < count) onIndex(next);
  };
  function zoomBy(factor: number) {
    const next = Math.min(MAX_ZOOM, Math.max(1, scale.get() * factor));
    scale.set(withTiming(next));
    x.set(withTiming(clamp(x.get(), imageWidth, width, next)));
    y.set(withTiming(clamp(y.get(), imageHeight, height, next)));
  }

  const pinch = Gesture.Pinch()
    .onStart(() => {
      start.set({ scale: scale.get(), x: x.get(), y: y.get() });
    })
    .onUpdate((e) => {
      scale.set(Math.min(MAX_ZOOM, Math.max(1, start.get().scale * e.scale)));
      x.set(clamp(x.get(), imageWidth, width, scale.get()));
      y.set(clamp(y.get(), imageHeight, height, scale.get()));
    });
  const pan = Gesture.Pan()
    .averageTouches(true)
    .onStart(() => {
      start.set({ scale: scale.get(), x: x.get(), y: y.get() });
    })
    .onUpdate((e) => {
      if (scale.get() > 1) {
        x.set(clamp(start.get().x + e.translationX, imageWidth, width, scale.get()));
        y.set(clamp(start.get().y + e.translationY, imageHeight, height, scale.get()));
      } else {
        x.set(e.translationX);
      }
    })
    .onEnd((e) => {
      if (scale.get() > 1) return;
      if (Math.abs(e.translationX) > 60) scheduleOnRN(go, e.translationX < 0 ? 1 : -1);
      x.set(withTiming(0));
    });
  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((e) => {
      if (scale.get() > 1) return reset();
      const zoom = 2.5;
      scale.set(withTiming(zoom));
      // Zoom towards the tapped point.
      x.set(withTiming(clamp((imageWidth / 2 - e.x) * zoom, imageWidth, width, zoom)));
      y.set(withTiming(clamp((imageHeight / 2 - e.y) * zoom, imageHeight, height, zoom)));
    });

  const picture = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  return (
    <View style={styles.root}>
      <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, doubleTap)}>
        <Animated.View style={[{ width: imageWidth }, picture]}>
          <StageImage shot={photo.shot} />
        </Animated.View>
      </GestureDetector>

      <View style={[styles.top, { paddingTop: insets.top + space.s }]}>
        <View style={styles.title}>
          <Txt variant="strong">{`${index + 1} / ${count}. ${photo.title}`}</Txt>
          <Txt variant="small" tone="muted">{l(photo.shot.description)}</Txt>
        </View>
        <Tool icon="close" label={t('photo.close')} onPress={onClose} />
      </View>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + space.m }]}>
        <Tool icon="chevron-back" label={t('photo.previous')} disabled={index === 0} onPress={() => go(-1)} />
        <Tool icon="remove" label={t('photo.zoomOut')} onPress={() => zoomBy(1 / 1.6)} />
        <Tool icon="add" label={t('photo.zoomIn')} onPress={() => zoomBy(1.6)} />
        <Tool icon="chevron-forward" label={t('photo.next')} disabled={index === count - 1} onPress={() => go(1)} />
      </View>
    </View>
  );
}

type ToolProps = { icon: keyof typeof Ionicons.glyphMap; label: string; disabled?: boolean; onPress: () => void };

function Tool({ icon, label, disabled, onPress }: ToolProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.tool, disabled && { opacity: 0.35 }]}
    >
      <Ionicons name={icon} size={24} color={color.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: space.m,
    paddingHorizontal: space.l,
    paddingBottom: space.s,
    backgroundColor: color.scrim,
  },
  title: { flex: 1, justifyContent: 'center' },
  bottom: { position: 'absolute', bottom: 0, flexDirection: 'row', gap: space.m },
  tool: {
    width: touch,
    height: touch,
    borderRadius: touch / 2,
    backgroundColor: color.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
