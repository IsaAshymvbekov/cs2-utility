import type { LineupFilters } from '@cs2/domain';
import type { ReactElement } from 'react';
import { FlatList, View } from 'react-native';

import { ErrorNotice } from '@/features/state';
import { useText } from '@/i18n';
import { Loading, page } from '@/ui/layout';
import { space } from '@/ui/tokens';

import { useLineupSearch } from '../api';
import { LineupRow } from './lineup-row';

type Props = {
  filters: LineupFilters;
  enabled?: boolean;
  showMap?: boolean;
  header: ReactElement;
  empty: ReactElement;
};

/** Endless list of lineups for the given filters. Used by Search and by each map. */
export function LineupResults({ filters, enabled = true, showMap = true, header, empty }: Props) {
  const { t } = useText();
  const query = useLineupSearch(filters, enabled);
  const rows = query.data?.pages.flat() ?? [];

  return (
    <FlatList
      style={page.fill}
      contentContainerStyle={[page.content, { gap: space.s }]}
      data={rows}
      keyExtractor={(row) => row.id}
      renderItem={({ item }) => <LineupRow lineup={item} showMap={showMap} />}
      ListHeaderComponent={header}
      ListHeaderComponentStyle={{ marginBottom: space.s }}
      ListEmptyComponent={
        query.isError ? (
          <ErrorNotice error={query.error} onRetry={() => void query.refetch()} />
        ) : query.isPending ? (
          <Loading label={t('state.loading')} />
        ) : (
          empty
        )
      }
      ListFooterComponent={query.isFetchingNextPage ? <Loading label={t('state.loading')} /> : <View />}
      onEndReachedThreshold={0.6}
      onEndReached={() => {
        if (query.hasNextPage && !query.isFetching) void query.fetchNextPage();
      }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    />
  );
}
