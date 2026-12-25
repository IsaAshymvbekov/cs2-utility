import type { LineupFilters } from '@cs2/domain';
import { Pressable, StyleSheet, View } from 'react-native';

import { useGrenades } from '@/features/maps/api';
import { useText } from '@/i18n';
import { Chip, ChipDivider, ChipRow } from '@/ui/controls';
import { GrenadeArt } from '@/ui/grenade-art';
import { SideEmblem } from '@/ui/side-emblem';
import { Txt } from '@/ui/text';
import { color, radius, space, touch } from '@/ui/tokens';

type Props = {
  filters: LineupFilters;
  onChange: (filters: LineupFilters) => void;
  /** Number of lineups by grenade id, when known. */
  counts?: Map<string, number>;
};

/** Pick by picture: grenade type, then team, then the finer filters. */
export function LineupPicker({ filters, onChange, counts }: Props) {
  const { t, l } = useText();
  const grenades = useGrenades();

  function toggle<K extends keyof LineupFilters>(key: K, value: LineupFilters[K]) {
    onChange({ ...filters, [key]: filters[key] === value ? undefined : value });
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.grenades}>
        {grenades.data?.map((g) => {
          const selected = filters.grenadeId === g.id;
          const count = counts ? (counts.get(g.id) ?? 0) : undefined;
          return (
            <Pressable
              key={g.id}
              accessibilityRole="button"
              accessibilityLabel={count === undefined ? l(g.name) : `${l(g.name)}, ${count}`}
              accessibilityState={{ selected }}
              onPress={() => toggle('grenadeId', g.id)}
              style={({ pressed }) => [styles.grenade, selected && styles.selected, pressed && styles.pressed]}
            >
              <GrenadeArt slug={g.slug} />
              <Txt variant="tag" tone={selected ? 'text' : 'muted'} numberOfLines={1}>
                {t(`grenadeShort.${g.slug}`, { defaultValue: l(g.name) })}
              </Txt>
              {count !== undefined && <Txt variant="strong">{count}</Txt>}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.teams}>
        {(['both', 'ct', 't'] as const).map((side) => {
          const selected = side === 'both' ? filters.side === undefined : filters.side === side;
          return (
            <Pressable
              key={side}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange({ ...filters, side: side === 'both' ? undefined : side })}
              style={[styles.team, selected && styles.teamOn]}
            >
              <SideEmblem side={side} size={24} />
              <Txt variant="strong" tone={selected ? 'text' : 'muted'}>
                {side === 'both' ? t('maps.all') : t(`side.${side}`)}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      <ChipRow>
        {(['a', 'b'] as const).map((site) => (
          <Chip key={site} label={t(`site.${site}`)} selected={filters.bombsite === site} onPress={() => toggle('bombsite', site)} />
        ))}
        <ChipDivider />
        {(['easy', 'medium', 'hard'] as const).map((level) => (
          <Chip key={level} label={t(`difficulty.${level}`)} selected={filters.difficulty === level} onPress={() => toggle('difficulty', level)} />
        ))}
        <ChipDivider />
        <Chip label={t('verification.verified')} selected={filters.verifiedOnly === true} onPress={() => toggle('verifiedOnly', true)} />
      </ChipRow>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.m },
  grenades: { flexDirection: 'row', gap: space.s },
  grenade: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 2,
    paddingVertical: space.m,
    borderRadius: radius.card,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: color.card,
  },
  selected: { borderColor: color.accent, backgroundColor: color.raised },
  pressed: { opacity: 0.7 },
  teams: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: radius.card, backgroundColor: color.card },
  team: {
    flex: 1,
    minHeight: touch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s,
    borderRadius: 9,
  },
  teamOn: { backgroundColor: color.raised },
});
