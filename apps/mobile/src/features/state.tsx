import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { useText } from '@/i18n';
import { Loading, Notice } from '@/ui/layout';

export function ErrorNotice({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useText();
  if (error instanceof Error && error.name === 'NotConfiguredError') {
    return <Notice title={t('state.notConfigured')} hint={t('state.notConfiguredHint')} />;
  }
  return (
    <Notice
      title={t('state.error')}
      hint={t('state.errorHint')}
      action={{ label: t('state.retry'), onPress: onRetry }}
    />
  );
}

/** Shows loading and error states, then hands over the data. */
export function Loaded<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  const { t } = useText();
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isError) return <ErrorNotice error={query.error} onRetry={() => void query.refetch()} />;
  return <Loading label={t('state.loading')} />;
}
