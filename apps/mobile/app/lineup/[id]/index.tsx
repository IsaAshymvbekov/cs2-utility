import { useLocalSearchParams } from 'expo-router';

import { LineupScreen } from '@/features/lineups/screens/lineup-screen';

export default function LineupRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LineupScreen key={id} id={id} />;
}
