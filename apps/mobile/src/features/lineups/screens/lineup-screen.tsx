import type { LineupDetail } from '@cs2/domain';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useText } from '@/i18n';
import { useDevice } from '@/lib/device-store';
import { logError } from '@/lib/log';
import { Button, Chip, IconButton } from '@/ui/controls';
import { page, Section } from '@/ui/layout';
import { TabStrip } from '@/ui/tabs';
import { Txt } from '@/ui/text';
import { color, maxContentWidth, radius, space } from '@/ui/tokens';

import { useAlternatives } from '../api';
import { CalloutsPanel, InfoPanel } from '../components/detail-panels';
import { LineupList } from '../components/lineup-row';
import { LineupFacts, VerificationTag } from '../components/lineup-tags';
import { PhotoViewer } from '../components/photo-viewer';
import { StageImage } from '../components/stage-image';
import { StagePager, usePhotos, useStageTitle } from '../components/stage-pager';
import { ThrowSequence } from '../components/throw-sequence';
import { VideoList } from '../components/video-list';
import { WithLineup } from './with-lineup';

type Tab = 'steps' | 'video' | 'callouts' | 'info';

export function LineupScreen({ id }: { id: string }) {
  return <WithLineup id={id}>{(lineup) => <Detail lineup={lineup} />}</WithLineup>;
}

function Detail({ lineup }: { lineup: LineupDetail }) {
  const { t, l } = useText();
  const insets = useSafeAreaInsets();
  const saved = useDevice((s) => s.favoriteIds.includes(lineup.id));
  const toggleFavorite = useDevice((s) => s.toggleFavorite);
  const viewed = useDevice((s) => s.viewedLineup);
  useEffect(() => viewed(lineup.id), [lineup.id, viewed]);

  const stageTitle = useStageTitle();
  const photos = usePhotos(lineup.steps);
  const alternatives = useAlternatives(lineup);
  const [stage, setStage] = useState(0);
  const [tab, setTab] = useState<Tab>('steps');
  const [photo, setPhoto] = useState<number | null>(null);
  const [variantIndex, setVariantIndex] = useState(0);
  const variant = lineup.throws[variantIndex] ?? lineup.throws[0];
  const covered = lineup.coverage.filter((c) => c.role === 'primary').map((c) => l(c.callout.name));
  const note = t(`verification.${lineup.verification}Note`, { build: lineup.verified_game_build ?? '' });

  const openPhoto = (shotId: string) => setPhoto(photos.findIndex((p) => p.shot.id === shotId));

  async function share() {
    const steps = lineup.steps.map((s, i) => `${i + 1}. ${l(s.instruction)}`).join('\n');
    try {
      await Share.share({ message: `${lineup.map.name}: ${l(lineup.name)}\n${note}\n\n${steps}` });
    } catch (error) {
      logError(error, { action: 'share' });
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: lineup.map.name,
          headerRight: () => (
            <View style={styles.headerTools}>
              <IconButton
                icon={saved ? 'star' : 'star-outline'}
                label={saved ? t('lineup.saved') : t('lineup.save')}
                selected={saved}
                onPress={() => toggleFavorite(lineup.id)}
              />
              <IconButton icon="share-outline" label={t('lineup.share')} onPress={() => void share()} />
            </View>
          ),
        }}
      />
      <ScrollView style={page.fill} contentContainerStyle={[page.content, styles.content]}>
        <View style={styles.head}>
          <Txt variant="title" style={styles.title}>{l(lineup.name)}</Txt>
          <VerificationTag value={lineup.verification} />
        </View>
        <LineupFacts lineup={lineup} />

        <StagePager steps={lineup.steps} index={stage} onIndex={setStage} onOpen={openPhoto} />

        <View style={styles.summary}>
          {variant && <Summary icon="walk" label={t('lineup.throw')} value={l(variant.technique.name)} />}
          <Summary icon="location" label={t('lineup.lands')} value={l(lineup.landing.name)} />
          <Summary icon="grid" label={t('lineup.covers')} value={covered.join(', ')} />
        </View>

        {lineup.verification !== 'verified' && (
          <Txt variant="small" tone={lineup.verification === 'demo' || lineup.verification === 'pending' ? 'muted' : 'warning'}>
            {note}
          </Txt>
        )}
        {lineup.description && <Txt tone="muted">{l(lineup.description)}</Txt>}

        {variant && (
          <View style={styles.card}>
            <Txt variant="heading">{t('lineup.keys')}</Txt>
            {lineup.throws.length > 1 && (
              <View style={styles.variants}>
                {lineup.throws.map((v, i) => (
                  <Chip
                    key={v.id}
                    label={i === 0 ? l(v.technique.name) : t('lineup.alternative', { name: l(v.technique.name) })}
                    selected={i === variantIndex}
                    onPress={() => setVariantIndex(i)}
                  />
                ))}
              </View>
            )}
            <ThrowSequence key={variant.id} variant={variant} />
            {variant.note && <Txt variant="small" tone="muted">{l(variant.note)}</Txt>}
          </View>
        )}

        <TabStrip
          value={tab}
          onChange={setTab}
          items={(['steps', 'video', 'callouts', 'info'] as const).map((value) => ({ value, label: t(`lineupTabs.${value}`) }))}
        />

        {tab === 'steps' && (
          <View style={styles.block}>
            <View style={styles.thumbs}>
              {lineup.steps.map((step, i) => (
                <Pressable
                  key={step.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${i + 1}. ${stageTitle(step)}`}
                  accessibilityState={{ selected: i === stage }}
                  onPress={() => setStage(i)}
                  style={[styles.thumb, i === stage && styles.thumbOn]}
                >
                  {step.screenshots[0] ? <StageImage shot={step.screenshots[0]} /> : <View style={styles.thumbEmpty} />}
                  <View style={styles.thumbText}>
                    <Txt variant="tag" tone={i === stage ? 'text' : 'muted'}>{`${i + 1}. ${stageTitle(step)}`}</Txt>
                  </View>
                </Pressable>
              ))}
            </View>
            {lineup.steps[stage] && <Txt variant="step">{l(lineup.steps[stage].instruction)}</Txt>}
            <Button
              kind="secondary"
              label={t('lineup.allSteps')}
              onPress={() => router.push({ pathname: '/lineup/[id]/steps', params: { id: lineup.id } })}
            />
          </View>
        )}
        {tab === 'video' && <VideoList videos={lineup.videos} />}
        {tab === 'callouts' && <CalloutsPanel lineup={lineup} />}
        {tab === 'info' && variant && <InfoPanel lineup={lineup} variant={variant} />}

        {alternatives.data && alternatives.data.length > 0 && (
          <Section title={t('lineup.otherWays')}>
            <LineupList lineups={alternatives.data} />
          </Section>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.m) }]}>
        <View style={styles.footerInner}>
          <Button
            grow
            label={t('lineup.practice')}
            icon={<Ionicons name="play" size={18} color={color.onAccent} />}
            onPress={() => router.push({ pathname: '/lineup/[id]/practice', params: { id: lineup.id, throw: String(variantIndex) } })}
          />
          <Button
            grow
            kind="secondary"
            selected={saved}
            label={saved ? t('lineup.saved') : t('lineup.save')}
            icon={<Ionicons name={saved ? 'star' : 'star-outline'} size={18} color={saved ? color.accent : color.text} />}
            onPress={() => toggleFavorite(lineup.id)}
          />
        </View>
      </View>
      <PhotoViewer photos={photos} index={photo} onIndex={setPhoto} onClose={() => setPhoto(null)} />
    </>
  );
}

function Summary({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View style={styles.summaryItem}>
      <Ionicons name={icon} size={18} color={color.muted} />
      <Txt variant="small" tone="muted">{label}</Txt>
      <Txt variant="strong">{value}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.l, paddingTop: space.s },
  headerTools: { flexDirection: 'row' },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s },
  title: { flexShrink: 1 },
  summary: { flexDirection: 'row', gap: space.s },
  summaryItem: { flex: 1, gap: 2, paddingVertical: space.m, paddingHorizontal: 10, borderRadius: radius.card, backgroundColor: color.card },
  card: { gap: space.m, padding: space.l, borderRadius: radius.card, backgroundColor: color.card },
  variants: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  block: { gap: space.m },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  thumb: {
    flexGrow: 1,
    flexBasis: '45%',
    borderRadius: radius.card,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
    backgroundColor: color.card,
  },
  thumbOn: { borderColor: color.accent },
  thumbEmpty: { height: 0 },
  thumbText: { padding: space.s, minHeight: 44, justifyContent: 'center' },
  footer: { borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.bg, paddingTop: space.m, paddingHorizontal: space.l },
  footerInner: { flexDirection: 'row', gap: space.s, width: '100%', maxWidth: maxContentWidth - space.l * 2, alignSelf: 'center' },
});
