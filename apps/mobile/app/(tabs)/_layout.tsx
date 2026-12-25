import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useText } from '@/i18n';
import { color, font } from '@/ui/tokens';

const tabs = [
  { name: 'index', key: 'home', icon: 'home' },
  { name: 'maps', key: 'maps', icon: 'map' },
  { name: 'search', key: 'search', icon: 'search' },
  { name: 'favorites', key: 'favorites', icon: 'bookmark' },
  { name: 'profile', key: 'profile', icon: 'person' },
] as const;

export default function TabsLayout() {
  const { t } = useText();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.text,
        tabBarInactiveTintColor: color.muted,
        tabBarStyle: { backgroundColor: color.bg, borderTopColor: color.line, height: 60 + bottom },
        tabBarItemStyle: { paddingHorizontal: 0 },
        tabBarLabelStyle: { fontFamily: font.strong, fontSize: 10, lineHeight: 15 },
        sceneStyle: { backgroundColor: color.bg },
      }}
    >
      {tabs.map(({ name, key, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: t(`tabs.${key}`),
            tabBarIcon: ({ focused }) => (
              <Ionicons name={focused ? icon : `${icon}-outline`} size={22} color={focused ? color.accent : color.muted} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
