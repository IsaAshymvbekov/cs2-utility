import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { color } from './tokens';

/** On touch screens arrows would sit in the way of the swipe, so only mouse users get them. */
const hasMouse = Platform.OS === 'web' && window.matchMedia('(hover: hover)').matches;

type Props = {
  index: number;
  onIndex: (index: number) => void;
  pages: { key: string; content: ReactNode }[];
  labels: { previous: string; next: string };
  /** Arrow buttons over the page, shown when there is a mouse. */
  arrows?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Pages you swipe sideways, kept in step with `index`. */
export function Pager({ index, onIndex, pages, labels, arrows, style }: Props) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [width, setWidth] = useState(0);
  const shown = useRef(index);
  // While an animated jump is running, the pages it passes are not reported.
  const jumpingTo = useRef<number | null>(null);

  useEffect(() => {
    if (width === 0 || index === shown.current) return;
    shown.current = index;
    jumpingTo.current = index;
    scroll.current?.scrollTo({ x: index * width, animated: true });
  }, [index, width]);

  return (
    <View
      style={style}
      onLayout={(e) => {
        const next = Math.round(e.nativeEvent.layout.width);
        if (next === width) return;
        setWidth(next);
        requestAnimationFrame(() => scroll.current?.scrollTo({ x: shown.current * next, animated: false }));
      }}
    >
      {width > 0 && (
        <ScrollView
          ref={scroll}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScrollBeginDrag={() => {
            jumpingTo.current = null;
          }}
          onScroll={(e) => {
            const page = Math.min(pages.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / width)));
            if (jumpingTo.current !== null) {
              if (page === jumpingTo.current) jumpingTo.current = null;
              return;
            }
            if (page !== shown.current) {
              shown.current = page;
              onIndex(page);
            }
          }}
        >
          {pages.map((p, i) => (
            <View
              key={p.key}
              style={{ width }}
              aria-hidden={i !== index}
              importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'}
              accessibilityElementsHidden={i !== index}
            >
              {p.content}
            </View>
          ))}
        </ScrollView>
      )}
      {arrows && hasMouse && index > 0 && (
        <Arrow side="left" label={labels.previous} onPress={() => onIndex(index - 1)} />
      )}
      {arrows && hasMouse && index < pages.length - 1 && (
        <Arrow side="right" label={labels.next} onPress={() => onIndex(index + 1)} />
      )}
    </View>
  );
}

function Arrow({ side, label, onPress }: { side: 'left' | 'right'; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.arrow, side === 'left' ? { left: 4 } : { right: 4 }]}
    >
      <View style={styles.arrowDot}>
        <Ionicons name={side === 'left' ? 'chevron-back' : 'chevron-forward'} size={20} color={color.text} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  arrow: { position: 'absolute', top: '50%', marginTop: -24, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  arrowDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: color.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
