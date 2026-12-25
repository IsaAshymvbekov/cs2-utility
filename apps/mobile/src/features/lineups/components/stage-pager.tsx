import type { LineupStep } from '@cs2/domain';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useText } from '@/i18n';
import { Pager } from '@/ui/pager';
import { Txt } from '@/ui/text';
import { color, radius, space } from '@/ui/tokens';

import type { Photo } from './photo-viewer';
import { StageImage } from './stage-image';

export function useStageTitle() {
  const { t, l } = useText();
  return (step: LineupStep) => (step.title ? l(step.title) : t(`stage.${step.stage}`));
}

/** Every screenshot in stage order, for the full-screen viewer. */
export function usePhotos(steps: LineupStep[]): Photo[] {
  const title = useStageTitle();
  return steps.flatMap((step) => step.screenshots.map((shot) => ({ shot, title: title(step) })));
}

type ImageProps = { step: LineupStep; onOpen: (shotId: string) => void; counter?: string };

/** The first screenshot of a stage. Tapping opens it full screen, where the rest follow. */
export function StageFigure({ step, onOpen, counter }: ImageProps) {
  const { t, l } = useText();
  const title = useStageTitle();
  const shot = step.screenshots[0];
  if (!shot) {
    return (
      <View style={[styles.frame, styles.missing]}>
        <Txt variant="strong">{title(step)}</Txt>
        <Txt variant="small" tone="muted">{t('lineup.noPhoto')}</Txt>
        {counter && <Counter text={counter} />}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title(step)}. ${l(shot.description)}. ${t('photo.open')}`}
      onPress={() => onOpen(shot.id)}
      style={styles.frame}
    >
      <StageImage shot={shot} />
      {counter && <Counter text={counter} />}
      {step.screenshots.length > 1 && (
        <View style={[styles.badge, styles.more]}>
          <Txt variant="tag">{t('photo.more', { count: step.screenshots.length - 1 })}</Txt>
        </View>
      )}
    </Pressable>
  );
}

function Counter({ text }: { text: string }) {
  return (
    <View style={[styles.badge, styles.counter]}>
      <Txt variant="tag">{text}</Txt>
    </View>
  );
}

type PagerProps = { steps: LineupStep[]; index: number; onIndex: (index: number) => void; onOpen: (shotId: string) => void };

export function StagePager({ steps, index, onIndex, onOpen }: PagerProps) {
  const { t } = useText();
  const pages = useMemo(
    () =>
      steps.map((step, i) => ({
        key: step.id,
        content: <StageFigure step={step} onOpen={onOpen} counter={`${i + 1} / ${steps.length}`} />,
      })),
    [steps, onOpen],
  );
  return (
    <Pager
      index={index}
      onIndex={onIndex}
      pages={pages}
      arrows
      labels={{ previous: t('lineup.previous'), next: t('lineup.next') }}
    />
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: radius.card, overflow: 'hidden' },
  missing: {
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: color.line,
    backgroundColor: color.card,
  },
  badge: { position: 'absolute', right: space.s, backgroundColor: color.scrim, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  counter: { top: space.s },
  more: { bottom: space.s },
});
