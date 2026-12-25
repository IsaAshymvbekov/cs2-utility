import type { LineupDetail } from '@cs2/domain';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Loaded } from '@/features/state';
import { useText } from '@/i18n';
import { Notice, page } from '@/ui/layout';

import { useLineup } from '../api';

/** Loads a lineup for the detail, steps and practice screens; they share one cached copy. */
export function WithLineup({ id, children }: { id: string; children: (lineup: LineupDetail) => ReactNode }) {
  const { t } = useText();
  const query = useLineup(id);
  return (
    <View style={page.fill}>
      <Loaded query={query}>
        {(lineup) =>
          lineup ? (
            children(lineup)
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
