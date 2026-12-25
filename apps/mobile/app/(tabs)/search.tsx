import { useLocalSearchParams } from 'expo-router';

import { SearchScreen } from '@/features/search/search-screen';

export default function SearchRoute() {
  const { grenade } = useLocalSearchParams<{ grenade?: string }>();
  return <SearchScreen key={grenade ?? 'all'} initialGrenadeId={grenade} />;
}
