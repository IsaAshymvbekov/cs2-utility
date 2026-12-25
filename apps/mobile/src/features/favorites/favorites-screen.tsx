import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLineupsByIds } from '@/features/lineups/api';
import { LineupList } from '@/features/lineups/components/lineup-row';
import { Loaded } from '@/features/state';
import { useText } from '@/i18n';
import { useDevice } from '@/lib/device-store';
import { Notice, page } from '@/ui/layout';
import { Txt } from '@/ui/text';
import { space } from '@/ui/tokens';

export function FavoritesScreen() {
  const { t } = useText();
  const insets = useSafeAreaInsets();
  const ids = useDevice((s) => s.favoriteIds);
  const query = useLineupsByIds(ids);

  return (
    <ScrollView style={page.fill} contentContainerStyle={[page.content, { paddingTop: insets.top + space.l }]}>
      <View>
        <Txt variant="display">{t('tabs.favorites')}</Txt>
        {ids.length > 0 && <Txt tone="muted">{t('favorites.onDevice')}</Txt>}
      </View>
      {ids.length === 0 ? (
        <Notice
          title={t('favorites.none')}
          hint={t('favorites.noneHint')}
          action={{ label: t('favorites.browse'), onPress: () => router.navigate('/maps') }}
        />
      ) : (
        <Loaded query={query}>{(lineups) => <LineupList lineups={lineups.filter((x) => ids.includes(x.id))} />}</Loaded>
      )}
    </ScrollView>
  );
}
