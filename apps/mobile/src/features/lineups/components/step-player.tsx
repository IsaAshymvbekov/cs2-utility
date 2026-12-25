import type { LineupDetail } from '@cs2/domain';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useText } from '@/i18n';
import { Button } from '@/ui/controls';
import { Txt } from '@/ui/text';
import { color, radius, space } from '@/ui/tokens';

/** One step at a time with a segmented progress bar. Segments can be tapped. */
export function StepPlayer({ steps }: { steps: LineupDetail['steps'] }) {
  const { t, l } = useText();
  const [index, setIndex] = useState(0);
  const step = steps[index];
  if (!step) return null;

  const total = steps.length;
  const isLast = index === total - 1;

  return (
    <View style={styles.card}>
      <View style={styles.bar}>
        {steps.map((s, i) => (
          <Pressable
            key={s.id}
            accessibilityRole="button"
            accessibilityLabel={t('lineup.stepOf', { n: i + 1, total })}
            accessibilityState={{ selected: i === index }}
            onPress={() => setIndex(i)}
            style={styles.segmentTouch}
          >
            <View style={[styles.segment, i <= index && styles.segmentOn]} />
          </Pressable>
        ))}
      </View>
      <View accessibilityLiveRegion="polite" style={styles.text}>
        <Txt variant="small" tone="muted">
          {t('lineup.stepOf', { n: index + 1, total })}
        </Txt>
        <Txt variant="step">{l(step.instruction)}</Txt>
      </View>
      <View style={styles.actions}>
        <Button
          kind="secondary"
          label={t('lineup.previous')}
          disabled={index === 0}
          onPress={() => setIndex(index - 1)}
          grow
        />
        <Button
          kind="secondary"
          label={isLast ? t('lineup.again') : t('lineup.next')}
          onPress={() => setIndex(isLast ? 0 : index + 1)}
          grow
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.card, borderRadius: radius.card, padding: space.l, gap: space.s },
  bar: { flexDirection: 'row', gap: 4, marginTop: -space.m },
  segmentTouch: { flex: 1, height: 44, justifyContent: 'center' },
  segment: { height: 4, borderRadius: 2, backgroundColor: color.line },
  segmentOn: { backgroundColor: color.accent },
  // Room for three lines, so the buttons stay put between short and long steps.
  text: { gap: space.xs, minHeight: 106 },
  actions: { flexDirection: 'row', gap: space.s },
});
