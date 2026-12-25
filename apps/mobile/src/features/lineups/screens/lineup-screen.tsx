import type { LineupDetail } from '@cs2/domain';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Loaded } from '@/features/state';
import { useText } from '@/i18n';
import { useDevice } from '@/lib/device-store';
import { logError } from '@/lib/log';
import { Button } from '@/ui/controls';
import { Notice, page, Section } from '@/ui/layout';
import { Txt } from '@/ui/text';
import { color, maxContentWidth, radius, space } from '@/ui/tokens';

import { useLineup } from '../api';
import { SideTag, VerificationTag } from '../components/lineup-tags';
import { StepPlayer } from '../components/step-player';
import { lineupMediaUrl } from '../media';

export function LineupScreen({ id }: { id: string }) {
  const { t } = useText();
  const query = useLineup(id);
  return (
    <View style={page.fill}>
      <Loaded query={query}>
        {(lineup) =>
          lineup ? (
            <Detail lineup={lineup} />
          ) : (
            <View style={page.content}>
              <Notice
                title={t('state.notFound')}
                hint={t('state.notFoundHint')}
                action={{ label: t('home.allMaps'), onPress: () => router.navigate('/maps') }}
              />
            </View>
          )
        }
      </Loaded>
    </View>
  );
}

function Detail({ lineup }: { lineup: LineupDetail }) {
  const { t, l } = useText();
  const insets = useSafeAreaInsets();
  const saved = useDevice((s) => s.favoriteIds.includes(lineup.id));
  const toggleFavorite = useDevice((s) => s.toggleFavorite);
  const viewed = useDevice((s) => s.viewedLineup);
  useEffect(() => viewed(lineup.id), [lineup.id, viewed]);

  const note = t(`verification.${lineup.verification}Note`, { build: lineup.verified_game_build });
  const images = lineup.media.filter((m) => m.kind === 'image' && m.role !== 'step');

  async function share() {
    const steps = lineup.steps.map((s) => `${s.position}. ${l(s.instruction)}`).join('\n');
    try {
      await Share.share({ message: `${lineup.map.name}: ${l(lineup.name)}\n${note}\n\n${steps}` });
    } catch (error) {
      logError(error, { action: 'share' });
    }
  }

  return (
    <>
      <ScrollView style={page.fill} contentContainerStyle={page.content}>
        <View style={styles.head}>
          <Txt tone="muted">{`${lineup.map.name}, ${l(lineup.grenade.name)}`}</Txt>
          <Txt variant="title">{l(lineup.name)}</Txt>
          <View style={styles.tags}>
            <SideTag side={lineup.side} />
            <VerificationTag value={lineup.verification} />
          </View>
        </View>

        <View style={[styles.note, lineup.verification === 'demo' && styles.demoNote]}>
          <Txt variant="small" tone={lineup.verification === 'outdated' ? 'warning' : 'muted'}>
            {note}
          </Txt>
        </View>

        {images.length > 0 ? (
          images.map((m) => (
            <View key={m.id} style={styles.figure}>
              <Image
                source={lineupMediaUrl(m.storage_path)}
                placeholder={m.blurhash ? { blurhash: m.blurhash } : undefined}
                style={styles.image}
                contentFit="cover"
                accessibilityLabel={m.role === 'step' ? undefined : t(`lineup.${m.role}`)}
              />
              {m.role !== 'step' && <Txt variant="small" tone="muted">{t(`lineup.${m.role}`)}</Txt>}
            </View>
          ))
        ) : (
          <View style={styles.noMedia}>
            <Txt variant="small" tone="muted">{t('lineup.noMedia')}</Txt>
          </View>
        )}

        <View style={styles.facts}>
          <Fact label={t('lineup.from')} value={l(lineup.start_area.name)} />
          <Fact label={t('lineup.to')} value={l(lineup.target_area.name)} />
          <Fact label={t('lineup.throw')} value={l(lineup.technique.name)} />
          <Fact label={t('lineup.difficulty')} value={t(`difficulty.${lineup.difficulty}`)} />
        </View>

        <Section title={t('lineup.aim')}>
          <Txt>{l(lineup.aim_description)}</Txt>
        </Section>

        <Section title={t('lineup.steps')}>
          <StepPlayer steps={lineup.steps} />
        </Section>

        {lineup.author && (
          <Txt variant="small" tone="muted">{t('lineup.author', { name: lineup.author.username })}</Txt>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.m) }]}>
        <View style={styles.footerInner}>
          <Button
            grow
            label={saved ? t('lineup.saved') : t('lineup.save')}
            kind={saved ? 'secondary' : 'primary'}
            selected={saved}
            icon={<Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={18} color={saved ? color.text : color.onAccent} />}
            onPress={() => toggleFavorite(lineup.id)}
          />
          <Button
            grow
            kind="secondary"
            label={t('lineup.share')}
            icon={<Ionicons name="share-outline" size={18} color={color.text} />}
            onPress={() => void share()}
          />
        </View>
      </View>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Txt variant="small" tone="muted">{label}</Txt>
      <Txt variant="strong">{value}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.xs },
  tags: { flexDirection: 'row', marginTop: space.xs },
  note: { borderLeftWidth: 3, borderLeftColor: color.line, paddingLeft: space.m, marginTop: -space.s },
  demoNote: { borderLeftColor: color.muted },
  figure: { gap: space.s },
  image: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.card, backgroundColor: color.card },
  noMedia: {
    height: 96,
    borderRadius: radius.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  facts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.l },
  fact: { width: '50%', paddingRight: space.m, gap: 2 },
  footer: { borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.bg, paddingTop: space.m, paddingHorizontal: space.l },
  footerInner: { flexDirection: 'row', gap: space.s, width: '100%', maxWidth: maxContentWidth - space.l * 2, alignSelf: 'center' },
});
