import type { LineupDetail } from '@cs2/domain';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useText } from '@/i18n';
import { Button } from '@/ui/controls';
import { page } from '@/ui/layout';
import { Txt } from '@/ui/text';
import { color, radius, space } from '@/ui/tokens';

import { VerificationTag } from '../components/lineup-tags';
import { PhotoViewer } from '../components/photo-viewer';
import { StageFigure, usePhotos, useStageTitle } from '../components/stage-pager';
import { ThrowSequence } from '../components/throw-sequence';
import { WithLineup } from './with-lineup';

export function StepsScreen({ id }: { id: string }) {
  return <WithLineup id={id}>{(lineup) => <Steps lineup={lineup} />}</WithLineup>;
}

/** All stages on one page, for learning a lineup before playing. */
function Steps({ lineup }: { lineup: LineupDetail }) {
  const { t, l } = useText();
  const stageTitle = useStageTitle();
  const photos = usePhotos(lineup.steps);
  const [photo, setPhoto] = useState<number | null>(null);
  const variant = lineup.throws[0];

  return (
    <>
      <Stack.Screen options={{ title: lineup.map.name }} />
      <ScrollView style={page.fill} contentContainerStyle={[page.content, styles.content]}>
        <View style={styles.head}>
          <Txt variant="title" style={{ flexShrink: 1 }}>{l(lineup.name)}</Txt>
          <VerificationTag value={lineup.verification} />
        </View>
        {lineup.steps.map((step, i) => (
          <View key={step.id} style={styles.step}>
            <View style={styles.stepHead}>
              <View style={styles.number}>
                <Txt variant="heading" tone="onAccent">{i + 1}</Txt>
              </View>
              <View style={styles.stepText}>
                <Txt variant="heading">{stageTitle(step)}</Txt>
                <Txt>{l(step.instruction)}</Txt>
              </View>
            </View>
            {step.screenshots.length > 0 && (
              <StageFigure
                step={step}
                counter={`${i + 1} / ${lineup.steps.length}`}
                onOpen={(shotId) => setPhoto(photos.findIndex((p) => p.shot.id === shotId))}
              />
            )}
            {step.stage === 'throw' && variant && <ThrowSequence variant={variant} />}
          </View>
        ))}
        {lineup.tip && (
          <View style={styles.tip}>
            <Ionicons name="bulb-outline" size={22} color={color.warning} />
            <View style={styles.stepText}>
              <Txt variant="strong">{t('lineup.tip')}</Txt>
              <Txt tone="muted">{l(lineup.tip)}</Txt>
            </View>
          </View>
        )}
        <Button
          label={t('lineup.practice')}
          icon={<Ionicons name="play" size={18} color={color.onAccent} />}
          onPress={() => router.push({ pathname: '/lineup/[id]/practice', params: { id: lineup.id } })}
        />
      </ScrollView>
      <PhotoViewer photos={photos} index={photo} onIndex={setPhoto} onClose={() => setPhoto(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: space.s },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s },
  step: { gap: space.m, paddingBottom: space.xl, borderBottomWidth: 1, borderBottomColor: color.line },
  stepHead: { flexDirection: 'row', gap: space.m },
  stepText: { flex: 1, gap: 2 },
  number: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center' },
  tip: { flexDirection: 'row', gap: space.m, padding: space.l, borderRadius: radius.card, backgroundColor: color.card },
});
