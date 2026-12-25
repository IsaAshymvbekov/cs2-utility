import type { LineupDetail } from '@cs2/domain';
import { useKeepAwake } from 'expo-keep-awake';
import { router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useText } from '@/i18n';
import { Button, IconButton } from '@/ui/controls';
import { page } from '@/ui/layout';
import { Pager } from '@/ui/pager';
import { Txt } from '@/ui/text';
import { color, maxContentWidth, space } from '@/ui/tokens';

import { PhotoViewer } from '../components/photo-viewer';
import { StageFigure, usePhotos, useStageTitle } from '../components/stage-pager';
import { ThrowSequence } from '../components/throw-sequence';
import { WithLineup } from './with-lineup';

type Props = { id: string; variantIndex: number };

export function PracticeScreen({ id, variantIndex }: Props) {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <WithLineup id={id}>{(lineup) => <Practice lineup={lineup} variantIndex={variantIndex} />}</WithLineup>
    </>
  );
}

/** One stage at a time, large, nothing else. The screen stays on while the player is in game. */
function Practice({ lineup, variantIndex }: { lineup: LineupDetail; variantIndex: number }) {
  useKeepAwake();
  const { t, l } = useText();
  const insets = useSafeAreaInsets();
  const stageTitle = useStageTitle();
  const photos = usePhotos(lineup.steps);
  const [index, setIndex] = useState(0);
  const [photo, setPhoto] = useState<number | null>(null);
  const total = lineup.steps.length;
  const isLast = index === total - 1;
  const variant = lineup.throws[variantIndex] ?? lineup.throws[0];

  const close = () =>
    router.canGoBack() ? router.back() : router.replace({ pathname: '/lineup/[id]', params: { id: lineup.id } });

  const pages = useMemo(
    () =>
      lineup.steps.map((step) => ({
        key: step.id,
        content: (
          <ScrollView contentContainerStyle={styles.page}>
            {step.screenshots.length > 0 && (
              <StageFigure step={step} onOpen={(shotId) => setPhoto(photos.findIndex((p) => p.shot.id === shotId))} />
            )}
            <Txt variant="title">{stageTitle(step)}</Txt>
            <Txt variant="practice">{l(step.instruction)}</Txt>
            {step.stage === 'throw' && variant && <ThrowSequence variant={variant} large />}
          </ScrollView>
        ),
      })),
    // The step texts change only with the lineup or the language, which also changes these helpers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lineup, variant, t],
  );

  return (
    <View style={[page.fill, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space.m) }]}>
      <View style={styles.top}>
        <View style={styles.bar}>
          {lineup.steps.map((s, i) => (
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
        <IconButton icon="close" label={t('lineup.endPractice')} onPress={close} />
      </View>
      <Pager
        style={styles.pager}
        index={index}
        onIndex={setIndex}
        pages={pages}
        labels={{ previous: t('lineup.previous'), next: t('lineup.next') }}
      />
      <View style={styles.actions}>
        <Button grow kind="secondary" label={t('lineup.previous')} disabled={index === 0} onPress={() => setIndex(index - 1)} />
        <Button grow label={isLast ? t('lineup.again') : t('lineup.next')} onPress={() => setIndex(isLast ? 0 : index + 1)} />
      </View>
      <PhotoViewer photos={photos} index={photo} onIndex={setPhoto} onClose={() => setPhoto(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingLeft: space.l, gap: space.s },
  bar: { flex: 1, flexDirection: 'row', gap: 4 },
  segmentTouch: { flex: 1, height: 48, justifyContent: 'center' },
  segment: { height: 5, borderRadius: 3, backgroundColor: color.line },
  segmentOn: { backgroundColor: color.accent },
  pager: { flex: 1 },
  page: { padding: space.l, gap: space.m, width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' },
  actions: { flexDirection: 'row', gap: space.s, paddingHorizontal: space.l, width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' },
});
