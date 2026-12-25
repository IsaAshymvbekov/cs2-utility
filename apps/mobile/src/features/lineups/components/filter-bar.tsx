import type { LineupFilters } from '@cs2/domain';

import { useGrenades } from '@/features/maps/api';
import { useText } from '@/i18n';
import { Chip, ChipDivider, ChipRow } from '@/ui/controls';
import { GrenadeIcon } from '@/ui/grenade-icon';
import { color } from '@/ui/tokens';

type Props = { filters: LineupFilters; onChange: (filters: LineupFilters) => void };

/** Two lines: grenade type, then side, site and difficulty. Tapping a selected chip clears it. */
export function FilterBar({ filters, onChange }: Props) {
  const { t, l } = useText();
  const grenades = useGrenades();

  function toggle<K extends keyof LineupFilters>(key: K, value: LineupFilters[K]) {
    onChange({ ...filters, [key]: filters[key] === value ? undefined : value });
  }

  return (
    <>
      <ChipRow>
        {grenades.data?.map((g) => {
          const selected = filters.grenadeId === g.id;
          return (
            <Chip
              key={g.id}
              label={l(g.name)}
              selected={selected}
              icon={<GrenadeIcon slug={g.slug} size={16} tint={selected ? color.text : color.muted} />}
              onPress={() => toggle('grenadeId', g.id)}
            />
          );
        })}
      </ChipRow>
      <ChipRow>
        {(['t', 'ct'] as const).map((side) => (
          <Chip key={side} label={t(`side.${side}`)} selected={filters.side === side} onPress={() => toggle('side', side)} />
        ))}
        <ChipDivider />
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
    </>
  );
}
