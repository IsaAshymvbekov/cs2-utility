import { draftRow, localizedText, toPayload, verification, type Draft, type DraftText, type Verification } from '@cs2/domain';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { z } from 'zod';

import { queryClient } from '@/lib/query';
import { db } from '@/lib/supabase';

const ROW = `id, map_id, grenade_id, side, bombsite, difficulty, name, description, tip, status, verification, verified_game_build,
  start_callout_id, landing_callout_id, target_callout_id,
  start_level_id, landing_level_id, start_x, start_y, landing_x, landing_y,
  coverage:lineup_coverage_areas(callout_id, role),
  steps:lineup_steps(stage, position, instruction, screenshots:lineup_screenshots(id, sort_order, storage_path, annotations)),
  throws:lineup_throw_mechanics(id, position, release_timing, technique:throw_techniques(id, slug),
    actions:lineup_actions(id, beat, sort_order, input, action)),
  videos:lineup_videos(id, title, original_url, start_seconds, sort_order, source:video_sources(creator_name, permission))`;

const listItem = z.object({
  id: z.uuid(),
  name: localizedText,
  status: z.enum(['draft', 'published', 'archived']),
  verification,
  map: z.object({ name: z.string() }),
  grenade: z.object({ slug: z.string() }),
});
export type EditorItem = z.infer<typeof listItem>;

export function useEditorList(enabled: boolean) {
  return useQuery({
    queryKey: ['editor', 'list'],
    enabled,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const { data } = await db()
        .from('lineups')
        .select('id, name, status, verification, map:maps(name), grenade:grenades(slug)')
        .neq('verification', 'demo')
        .order('status')
        .order('updated_at', { ascending: false })
        .order('id')
        .limit(200)
        .abortSignal(signal)
        .throwOnError();
      return z.array(listItem).parse(data);
    },
  });
}

/** Read fresh every time: editing an old copy would overwrite newer work. */
export function useEditorRow(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ['editor', 'row', id],
    enabled,
    staleTime: Infinity,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const { data } = await db().from('lineups').select(ROW).eq('id', id).abortSignal(signal).maybeSingle().throwOnError();
      return data ? draftRow.parse(data) : null;
    },
  });
}

const calloutItem = z.object({ id: z.uuid(), slug: z.string(), name: localizedText });
export type CalloutItem = z.infer<typeof calloutItem>;

const calloutsQuery = (mapId: string) =>
  queryOptions({
    queryKey: ['editor', 'callouts', mapId],
    queryFn: async ({ signal }) => {
      const { data } = await db()
        .from('map_callouts')
        .select('id, slug, name')
        .eq('map_id', mapId)
        .not('slug', 'like', 'demo-%')
        .order('slug')
        .abortSignal(signal)
        .throwOnError();
      return z.array(calloutItem).parse(data);
    },
  });

export function useCallouts(mapId: string) {
  return useQuery(calloutsQuery(mapId));
}

export async function addCallout(mapId: string, name: DraftText): Promise<string> {
  const id = randomUUID();
  const text = Object.fromEntries(Object.entries(name).filter(([, v]) => v.trim() !== '').map(([k, v]) => [k, v.trim()]));
  await db().from('map_callouts').insert({ id, map_id: mapId, slug: `c-${id.slice(0, 8)}`, name: text }).throwOnError();
  await queryClient.invalidateQueries({ queryKey: ['editor', 'callouts', mapId] });
  return id;
}

export function useTechniques() {
  return useQuery({
    queryKey: ['techniques'],
    queryFn: async ({ signal }) => {
      const { data } = await db().from('throw_techniques').select('id, slug, name').order('sort_order').abortSignal(signal).throwOnError();
      return z.array(calloutItem).parse(data);
    },
  });
}

/** Players' lists and the editor list are read again; the open draft is left alone. */
async function refresh() {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['lineups'] }),
    queryClient.invalidateQueries({ queryKey: ['maps'] }),
    queryClient.invalidateQueries({ queryKey: ['editor', 'list'] }),
  ]);
}

export async function saveDraft(draft: Draft): Promise<void> {
  await db().rpc('save_lineup', { p: toPayload(draft) }).throwOnError();
  await refresh();
}

export async function setStatus(id: string, status: 'published' | 'archived'): Promise<void> {
  await db().from('lineups').update({ status }).eq('id', id).select('id').single().throwOnError();
  await refresh();
}

export async function setVerification(id: string, status: Exclude<Verification, 'demo'>, build: string, notes: string): Promise<void> {
  await db()
    .rpc('set_verification', { p_lineup: id, p_status: status, p_game_build: build || null, p_notes: notes || null })
    .throwOnError();
  await refresh();
}

export async function deleteLineup(id: string): Promise<void> {
  await db().from('lineups').delete().eq('id', id).select('id').single().throwOnError();
  await refresh();
}

/** Lets the user choose a screenshot, crops it to 16:9, shrinks it and uploads it. Null when cancelled. */
export async function pickAndUpload(lineupId: string): Promise<string | null> {
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  const asset = picked.assets?.[0];
  if (picked.canceled || !asset) return null;

  // Marks are stored relative to the picture, so every picture gets the frame the app shows.
  const wide = asset.width / asset.height > 16 / 9;
  const width = Math.floor(wide ? (asset.height * 16) / 9 : asset.width);
  const height = Math.floor(wide ? asset.height : (asset.width * 9) / 16);
  const context = ImageManipulator.manipulate(asset.uri).crop({
    originX: Math.floor((asset.width - width) / 2),
    originY: Math.floor((asset.height - height) / 2),
    width,
    height,
  });
  if (width > 1920) context.resize({ width: 1920 });
  const image = await context.renderAsync();
  const file = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  const body = await (await fetch(file.uri)).arrayBuffer();

  const path = `${lineupId}/${randomUUID()}.jpg`;
  const { error } = await db().storage.from('lineup-media').upload(path, body, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (error) throw error;
  return path;
}

/** Title and creator as YouTube publishes them, or null when the video is private or cannot be embedded. */
export async function lookUpVideo(url: string): Promise<{ title: string; creator: string } | null> {
  const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`);
  if (!response.ok) return null;
  const info = z.object({ title: z.string(), author_name: z.string() }).parse(await response.json());
  return { title: info.title.slice(0, 200), creator: info.author_name.slice(0, 120) };
}
