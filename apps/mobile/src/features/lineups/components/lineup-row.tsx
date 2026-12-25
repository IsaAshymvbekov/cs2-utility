import { mainTechnique, type LineupSummary } from '@cs2/domain';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { useText } from '@/i18n';
import { GrenadeIcon } from '@/ui/grenade-icon';
import { Txt } from '@/ui/text';
import { color, radius, space } from '@/ui/tokens';

import { SideTag, VerificationTag } from './lineup-tags';

export function LineupRow({ lineup, showMap = true }: { lineup: LineupSummary; showMap?: boolean }) {
  const { t, l } = useText();
  const technique = mainTechnique(lineup);
  const facts = [
    showMap ? lineup.map.name : null,
    lineup.bombsite ? t(`site.${lineup.bombsite}`) : null,
    technique ? l(technique) : null,
    t(`difficulty.${lineup.difficulty}`),
  ].filter(Boolean);

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: '/lineup/[id]', params: { id: lineup.id } })}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <GrenadeIcon slug={lineup.grenade.slug} />
      </View>
      <View style={styles.body}>
        <Txt variant="strong" numberOfLines={2}>
          {l(lineup.name)}
        </Txt>
        <Txt variant="small" tone="muted" numberOfLines={1}>
          {facts.join(', ')}
        </Txt>
        <View style={styles.tags}>
          <SideTag side={lineup.side} />
          <VerificationTag value={lineup.verification} />
        </View>
      </View>
    </Pressable>
  );
}

export function LineupList({ lineups }: { lineups: LineupSummary[] }) {
  return (
    <View style={styles.list}>
      {lineups.map((lineup) => (
        <LineupRow key={lineup.id} lineup={lineup} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.s },
  row: {
    flexDirection: 'row',
    gap: space.m,
    padding: space.m,
    borderRadius: radius.card,
    backgroundColor: color.card,
  },
  pressed: { backgroundColor: color.raised },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.card,
    backgroundColor: color.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: 2 },
  tags: { flexDirection: 'row', gap: 6, marginTop: space.xs },
});
