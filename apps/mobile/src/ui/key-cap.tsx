import type { KeyState } from '@cs2/domain';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { Txt } from './text';
import { color, space } from './tokens';

type Props = {
  /** Key text, or which mouse button. */
  face: { key: string } | { mouse: 'left' | 'right' };
  /** Hold, press or release: always written out, never shown by animation alone. */
  caption: string;
  label: string;
  state: KeyState;
  large?: boolean;
  onPress: () => void;
};

export function KeyCap({ face, caption, label, state, large, onPress }: Props) {
  // Reanimated turns this into an instant change when Reduce Motion is on.
  const down = useSharedValue(0);
  useEffect(() => {
    down.set(withTiming(state === 'down' ? 1 : 0, { duration: 140 }));
  }, [state, down]);

  const cap = useAnimatedStyle(() => ({
    transform: [{ translateY: down.get() * 4 }],
    borderBottomWidth: 5 - down.get() * 4,
    backgroundColor: interpolateColor(down.get(), [0, 1], [color.raised, color.accent]),
  }));

  const ink = state === 'down' ? color.onAccent : color.text;
  const size = large ? 64 : 48;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.wrap}>
      <View style={{ height: size + 6 }}>
        <Animated.View
          style={[styles.cap, { minWidth: size, height: size }, state === 'released' && styles.released, cap]}
        >
          {'key' in face ? (
            <Txt variant={large ? 'heading' : 'strong'} style={{ color: ink }}>
              {face.key}
            </Txt>
          ) : (
            <Mouse button={face.mouse} ink={ink} size={large ? 38 : 28} />
          )}
        </Animated.View>
      </View>
      <Txt variant="small" tone={state === 'idle' ? 'muted' : 'text'}>
        {caption}
      </Txt>
    </Pressable>
  );
}

function Mouse({ button, ink, size }: { button: 'left' | 'right'; ink: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={button === 'left' ? 'M12 2v8H5V9a7 7 0 0 1 7-7Z' : 'M12 2v8h7V9a7 7 0 0 0-7-7Z'} fill={ink} />
      <Rect x={5} y={2} width={14} height={20} rx={7} stroke={ink} strokeWidth={1.6} />
      <Path d="M12 2v8M5 10h14" stroke={ink} strokeWidth={1.6} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.xs },
  cap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.m,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: color.keyEdge,
  },
  released: { borderColor: color.accent },
});
