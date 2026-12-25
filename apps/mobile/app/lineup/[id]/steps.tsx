import { useLocalSearchParams } from 'expo-router';

import { StepsScreen } from '@/features/lineups/screens/steps-screen';

export default function StepsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <StepsScreen id={id} />;
}
