import type { Session } from '@supabase/supabase-js';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { create } from 'zustand';

import { queryClient } from '@/lib/query';
import { db, isConfigured } from '@/lib/supabase';

type SessionState = { session: Session | null; ready: boolean };

export const useSession = create<SessionState>(() => ({ session: null, ready: !isConfigured }));

if (isConfigured) {
  db().auth.onAuthStateChange((_event, session) => {
    const before = useSession.getState().session?.user.id;
    useSession.setState({ session, ready: true });
    // Cached rows belong to whoever was signed in when they were read.
    if (before !== session?.user.id) void queryClient.invalidateQueries();
  });
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await db().auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const { error } = await db().auth.signOut({ scope: 'local' });
  if (error) throw error;
}

/** The role only decides what is shown. The database checks it again on every write. */
export function useIsStaff(): boolean {
  const userId = useSession((s) => s.session?.user.id);
  const query = useQuery({
    queryKey: ['role', userId],
    enabled: userId !== undefined,
    queryFn: async ({ signal }) => {
      const { data } = await db()
        .from('user_access')
        .select('role')
        .eq('user_id', userId ?? '')
        .abortSignal(signal)
        .maybeSingle()
        .throwOnError();
      return z.object({ role: z.enum(['user', 'moderator', 'admin']) }).nullable().parse(data)?.role ?? 'user';
    },
  });
  return query.data === 'admin' || query.data === 'moderator';
}
