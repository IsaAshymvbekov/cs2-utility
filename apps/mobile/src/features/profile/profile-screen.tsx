import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { signOut, useIsStaff, useSession } from '@/features/auth/session';
import { useLineupsByIds } from '@/features/lineups/api';
import { LineupList } from '@/features/lineups/components/lineup-row';
import { Loaded } from '@/features/state';
import { useText } from '@/i18n';
import { useDevice } from '@/lib/device-store';
import { logError } from '@/lib/log';
import { Button, Chip } from '@/ui/controls';
import { page, Section } from '@/ui/layout';
import { Txt } from '@/ui/text';
import { space } from '@/ui/tokens';

export function ProfileScreen() {
  const { t } = useText();
  const insets = useSafeAreaInsets();
  const { language, setLanguage, favoriteIds, recentLineupIds, clearHistory } = useDevice();
  const email = useSession((s) => s.session?.user.email);
  const isStaff = useIsStaff();
  const recent = useLineupsByIds(recentLineupIds.slice(0, 5));

  return (
    <ScrollView style={page.fill} contentContainerStyle={[page.content, { paddingTop: insets.top + space.l }]}>
      <View style={styles.head}>
        <Txt variant="display">{email ? t('profile.account') : t('profile.guest')}</Txt>
        {email && <Txt>{email}</Txt>}
        <Txt tone="muted">{t('profile.guestHint')}</Txt>
      </View>

      {isStaff && <Button label={t('editor.open')} onPress={() => router.push('/editor')} />}
      {email ? (
        <Button
          kind="secondary"
          label={t('auth.signOut')}
          onPress={() => {
            signOut().catch((error: unknown) => logError(error, { action: 'sign out' }));
          }}
        />
      ) : (
        <Button kind="secondary" label={t('auth.signIn')} onPress={() => router.push('/sign-in')} />
      )}

      <Button
        kind="secondary"
        label={`${t('profile.saved')}: ${favoriteIds.length}`}
        onPress={() => router.navigate('/favorites')}
      />

      {recentLineupIds.length > 0 && (
        <Section title={t('profile.recent')}>
          <Loaded query={recent}>{(lineups) => <LineupList lineups={lineups} />}</Loaded>
        </Section>
      )}

      <Section title={t('profile.language')}>
        <View style={styles.chips}>
          <Chip label={t('profile.auto')} selected={language === null} onPress={() => setLanguage(null)} />
          <Chip label="English" selected={language === 'en'} onPress={() => setLanguage('en')} />
          <Chip label="Русский" selected={language === 'ru'} onPress={() => setLanguage('ru')} />
        </View>
      </Section>

      <Section title={t('keys.settings')}>
        <Button kind="secondary" label={t('keys.open')} onPress={() => router.push('/settings/keys')} />
      </Section>

      {recentLineupIds.length > 0 && (
        <Section title={t('profile.history')}>
          <Button kind="secondary" label={t('profile.clearHistory')} onPress={clearHistory} />
        </Section>
      )}

      <Txt variant="small" tone="muted">
        {t('profile.about')}
      </Txt>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
