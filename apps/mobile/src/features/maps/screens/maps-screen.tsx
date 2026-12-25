import { useState } from 'react';
import { FlatList, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorNotice } from '@/features/state';
import { useText } from '@/i18n';
import { Chip, ChipRow } from '@/ui/controls';
import { Loading, Notice, page } from '@/ui/layout';
import { SearchField } from '@/ui/search-field';
import { Txt } from '@/ui/text';
import { space } from '@/ui/tokens';

import { useGrenades, useMaps } from '../api';
import { MapCard } from '../components/map-card';

type Pool = 'all' | 'active' | 'reserve';

export function MapsScreen() {
  const { t } = useText();
  const insets = useSafeAreaInsets();
  const maps = useMaps();
  const grenades = useGrenades();
  const [text, setText] = useState('');
  const [pool, setPool] = useState<Pool>('all');
  // One column when the text would be cramped at the user's font size.
  const { width, fontScale } = useWindowDimensions();
  const columns = width / fontScale >= 340 ? 2 : 1;

  const needle = text.trim().toLowerCase();
  const visible = (maps.data ?? []).filter(
    (m) => m.name.toLowerCase().includes(needle) && (pool === 'all' || m.is_active_duty === (pool === 'active')),
  );

  return (
    <FlatList
      key={columns}
      numColumns={columns}
      columnWrapperStyle={columns > 1 ? { gap: space.s } : undefined}
      style={page.fill}
      contentContainerStyle={[page.content, { gap: space.s, paddingTop: insets.top + space.l }]}
      data={visible}
      keyExtractor={(m) => m.id}
      renderItem={({ item }) => (
        <View style={{ flex: 1 / columns }}>
          <MapCard map={item} grenades={grenades.data} />
        </View>
      )}
      ListHeaderComponent={
        <View style={{ gap: space.m, marginBottom: space.s }}>
          <Txt variant="display">{t('tabs.maps')}</Txt>
          <SearchField value={text} onChange={setText} label={t('maps.find')} clearLabel={t('search.clearText')} />
          <ChipRow>
            {(['all', 'active', 'reserve'] as const).map((p) => (
              <Chip key={p} label={t(`maps.${p}`)} selected={pool === p} onPress={() => setPool(p)} />
            ))}
          </ChipRow>
        </View>
      }
      ListEmptyComponent={
        maps.isError ? (
          <ErrorNotice error={maps.error} onRetry={() => void maps.refetch()} />
        ) : maps.isPending ? (
          <Loading label={t('state.loading')} />
        ) : (
          <Notice title={t('maps.none')} hint={t('maps.noneHint')} />
        )
      }
      keyboardShouldPersistTaps="handled"
    />
  );
}
