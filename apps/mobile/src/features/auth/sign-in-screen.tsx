import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { z } from 'zod';

import { useText } from '@/i18n';
import { logError } from '@/lib/log';
import { Button } from '@/ui/controls';
import { Field } from '@/ui/field';
import { page } from '@/ui/layout';
import { Txt } from '@/ui/text';
import { space } from '@/ui/tokens';

import { signIn } from './session';

type Failure = 'email' | 'password' | 'wrong' | 'failed';

export function SignInScreen() {
  const { t } = useText();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [failure, setFailure] = useState<Failure | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    const address = email.trim();
    if (!z.email().safeParse(address).success) return setFailure('email');
    if (password === '') return setFailure('password');
    setBusy(true);
    setFailure(null);
    try {
      await signIn(address, password);
      if (router.canGoBack()) router.back();
      else router.replace('/profile');
    } catch (error) {
      const wrong = error instanceof Error && 'code' in error && error.code === 'invalid_credentials';
      if (!wrong) logError(error, { action: 'sign in' });
      setFailure(wrong ? 'wrong' : 'failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={page.fill} contentContainerStyle={[page.content, { gap: space.l }]} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: '' }} />
      <Txt variant="display">{t('auth.title')}</Txt>
      <Txt tone="muted">{t('auth.staffOnly')}</Txt>
      <Field label={t('auth.email')} value={email} onChange={setEmail} kind="email" />
      <Field label={t('auth.password')} value={password} onChange={setPassword} kind="password" onSubmit={() => void submit()} />
      {failure && (
        <View accessibilityLiveRegion="polite">
          <Txt tone="danger">{t(`auth.error.${failure}`)}</Txt>
        </View>
      )}
      <Button label={busy ? t('auth.signingIn') : t('auth.signIn')} disabled={busy} onPress={() => void submit()} />
    </ScrollView>
  );
}
