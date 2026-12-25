import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
// Demo drawings ship with the web preview instead of the storage bucket.
const demoHost = process.env.EXPO_PUBLIC_DEMO_MEDIA_URL ?? 'https://isaashymvbekov.github.io/cs2-utility';

export class NotConfiguredError extends Error {
  constructor() {
    super('EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are not set');
    this.name = 'NotConfiguredError';
  }
}

// Sessions arrive with sign-in in Phase 3; until then every request is anonymous.
const client =
  url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

export function db() {
  if (!client) throw new NotConfiguredError();
  return client;
}

/** The only place that knows where media is hosted. */
export function mediaUrl(path: string): string {
  return path.startsWith('demo/') ? `${demoHost}/${path}` : `${url}/storage/v1/object/public/lineup-media/${path}`;
}
