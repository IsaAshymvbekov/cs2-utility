import { useLocalSearchParams } from 'expo-router';

import { EditorScreen } from '@/features/editor/editor-screen';

export default function EditorRoute() {
  const { id, new: isNew } = useLocalSearchParams<{ id: string; new?: string }>();
  return <EditorScreen key={id} id={id} isNew={isNew === '1'} />;
}
