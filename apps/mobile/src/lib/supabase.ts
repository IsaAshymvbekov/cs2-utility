import { createClient } from '@supabase/supabase-js';

import { authStorage } from './auth-storage';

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

const client =
  url && key ? createClient(url, key, { auth: { storage: authStorage, detectSessionInUrl: false } }) : null;

export const isConfigured = client !== null;

export function db() {
  if (!client) throw new NotConfiguredError();
  return client;
}

/** The only place that knows where media is hosted. */
export function mediaUrl(path: string): string {
  return path.startsWith('demo/') ? `${demoHost}/${path}` : `${url}/storage/v1/object/public/lineup-media/${path}`;
}
