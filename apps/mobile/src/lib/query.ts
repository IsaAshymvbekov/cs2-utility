import { QueryCache, QueryClient } from '@tanstack/react-query';

import { NotConfiguredError } from './supabase';
import { logError } from './log';

export const CATALOGUE_STALE_MS = 60 * 60 * 1000;

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: (error, query) => logError(error, { key: query.queryKey }) }),
  defaultOptions: {
    queries: {
      staleTime: CATALOGUE_STALE_MS,
      retry: (count, error) => !(error instanceof NotConfiguredError) && count < 2,
    },
  },
});
