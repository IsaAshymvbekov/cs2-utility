import { useLocalSearchParams } from 'expo-router';

import { PracticeScreen } from '@/features/lineups/screens/practice-screen';

export default function PracticeRoute() {
  const { id, throw: variant } = useLocalSearchParams<{ id: string; throw?: string }>();
  return <PracticeScreen id={id} variantIndex={Number(variant) || 0} />;
}
