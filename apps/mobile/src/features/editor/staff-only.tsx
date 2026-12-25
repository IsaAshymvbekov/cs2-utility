import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useIsStaff, useSession } from '@/features/auth/session';
import { useText } from '@/i18n';
import { Loading, Notice, page } from '@/ui/layout';

export function StaffOnly({ children }: { children: ReactNode }) {
  const { t } = useText();
  const { session, ready } = useSession();
  const isStaff = useIsStaff();
  if (isStaff) return <>{children}</>;
  return (
    <View style={page.fill}>
      <View style={page.content}>
        {!ready ? (
          <Loading label={t('state.loading')} />
        ) : session ? (
          <Notice title={t('editor.noAccess')} hint={t('editor.noAccessHint', { email: session.user.email ?? '' })} />
        ) : (
          <Notice title={t('editor.signInFirst')} action={{ label: t('auth.signIn'), onPress: () => router.push('/sign-in') }} />
        )}
      </View>
    </View>
  );
}
