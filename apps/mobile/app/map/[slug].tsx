import { useLocalSearchParams } from 'expo-router';

import { MapScreen } from '@/features/maps/screens/map-screen';

export default function MapRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <MapScreen slug={slug} />;
}
