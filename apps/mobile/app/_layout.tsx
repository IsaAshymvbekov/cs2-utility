import { GolosText_400Regular } from '@expo-google-fonts/golos-text/400Regular';
import { GolosText_600SemiBold } from '@expo-google-fonts/golos-text/600SemiBold';
import { SofiaSansCondensed_700Bold } from '@expo-google-fonts/sofia-sans-condensed/700Bold';
import { SofiaSansCondensed_800ExtraBold } from '@expo-google-fonts/sofia-sans-condensed/800ExtraBold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { useText } from '@/i18n';
import { logError } from '@/lib/log';
import { queryClient } from '@/lib/query';
import { Notice, page } from '@/ui/layout';
import { color, font } from '@/ui/tokens';

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: color.accent,
    background: color.bg,
    card: color.bg,
    text: color.text,
    border: color.line,
  },
};

export default function RootLayout() {
  const { t } = useText();
  const [loaded, fontError] = useFonts({
    GolosText_400Regular,
    GolosText_600SemiBold,
    SofiaSansCondensed_700Bold,
    SofiaSansCondensed_800ExtraBold,
  });
  useEffect(() => {
    if (fontError) logError(fontError, { stage: 'fonts' });
  }, [fontError]);
  // A failed font falls back to the system font instead of blocking the app.
  if (!loaded && !fontError) return <View style={page.fill} />;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            title: '',
            headerBackTitle: t('state.back'),
            headerShadowVisible: false,
            headerTintColor: color.text,
            headerTitleStyle: { fontFamily: font.heading },
            contentStyle: { backgroundColor: color.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const { t } = useText();
  useEffect(() => logError(error, { stage: 'render' }), [error]);
  return (
    <View style={[page.fill, { justifyContent: 'center', padding: 24 }]}>
      <Notice title={t('state.error')} action={{ label: t('state.retry'), onPress: () => void retry() }} />
    </View>
  );
}
