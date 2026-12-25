import type { LineupFilters } from '@cs2/domain';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LineupPicker } from '@/features/lineups/components/lineup-picker';
import { LineupResults } from '@/features/lineups/components/lineup-results';
import { useMaps } from '@/features/maps/api';
import { useText } from '@/i18n';
import { Chip, ChipRow } from '@/ui/controls';
import { Notice, page } from '@/ui/layout';
import { SearchField } from '@/ui/search-field';
import { Txt } from '@/ui/text';
import { space } from '@/ui/tokens';

function useDebounced<T>(value: T, ms = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/** Mounted again (by key) when Home opens it with a different grenade. */
export function SearchScreen({ initialGrenadeId }: { initialGrenadeId?: string }) {
  const { t } = useText();
  const insets = useSafeAreaInsets();
  const maps = useMaps();
  const [text, setText] = useState('');
  const [filters, setFilters] = useState<LineupFilters>({ grenadeId: initialGrenadeId });
  const query = useDebounced(text);

  return (
    <View style={[page.fill, { paddingTop: insets.top }]}>
      <LineupResults
        filters={{ ...filters, query }}
        header={
          <View style={{ gap: space.m }}>
            <Txt variant="display">{t('tabs.search')}</Txt>
            <SearchField value={text} onChange={setText} label={t('search.placeholder')} clearLabel={t('search.clearText')} />
            <LineupPicker filters={filters} onChange={setFilters} />
            <ChipRow>
              {maps.data?.map((m) => (
                <Chip
                  key={m.id}
                  label={m.name}
                  selected={filters.mapId === m.id}
                  onPress={() => setFilters({ ...filters, mapId: filters.mapId === m.id ? undefined : m.id })}
                />
              ))}
            </ChipRow>
          </View>
        }
        empty={
          <Notice
            title={t('search.none')}
            hint={t('search.noneHint')}
            action={{
              label: t('search.clear'),
              onPress: () => {
                setFilters({});
                setText('');
              },
            }}
          />
        }
      />
    </View>
  );
}
