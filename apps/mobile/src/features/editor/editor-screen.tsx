import {
  emptyDraft, emptyText, fromRow, isTranslated, noPoints, presetActions, publishProblems, saveProblems,
  type CoverageRole, type Draft, type DraftRow, type Verification,
} from '@cs2/domain';
import { randomUUID } from 'expo-crypto';
import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { VerificationTag } from '@/features/lineups/components/lineup-tags';
import { useGrenades, useMaps } from '@/features/maps/api';
import { Loaded } from '@/features/state';
import { useText } from '@/i18n';
import { logError } from '@/lib/log';
import { Button } from '@/ui/controls';
import { Field } from '@/ui/field';
import { Loading, Notice, page } from '@/ui/layout';
import { Txt } from '@/ui/text';
import { color, maxContentWidth, space } from '@/ui/tokens';

import { deleteLineup, saveDraft, setStatus, setVerification, useEditorRow, useTechniques } from './api';
import { BilingualField, Card, Choice, NewCallout, useCalloutOptions } from './components/inputs';
import { PointPicker } from './components/point-picker';
import { StageEditor } from './components/stage-editor';
import { ThrowEditor } from './components/throw-editor';
import { VideoEditor } from './components/video-editor';
import { StaffOnly } from './staff-only';

type Saved = Pick<DraftRow, 'status' | 'verification' | 'verified_game_build'>;

export function EditorScreen({ id, isNew }: { id: string; isNew: boolean }) {
  return (
    <StaffOnly>
      {isNew ? <NewLineup id={id} /> : <ExistingLineup id={id} />}
    </StaffOnly>
  );
}

function NewLineup({ id }: { id: string }) {
  const { t } = useText();
  const maps = useMaps();
  const grenades = useGrenades();
  const map = maps.data?.find((m) => m.is_active_duty) ?? maps.data?.[0];
  const grenade = grenades.data?.[0];
  if (!map || !grenade) return <Loading label={t('state.loading')} />;
  return <Editor initial={emptyDraft(id, map.id, grenade.id)} saved={null} />;
}

function ExistingLineup({ id }: { id: string }) {
  const { t } = useText();
  const query = useEditorRow(id, true);
  return (
    <View style={page.fill}>
      <Loaded query={query}>
        {(row) =>
          row && row.verification !== 'demo' ? (
            <Editor initial={fromRow(row)} saved={row} />
          ) : (
            <View style={page.content}>
              <Notice title={t('state.notFound')} />
            </View>
          )
        }
      </Loaded>
    </View>
  );
}

type Message = { tone: 'verified' | 'danger'; text: string };

function Editor({ initial, saved: initialSaved }: { initial: Draft; saved: Saved | null }) {
  const { t, l } = useText();
  const insets = useSafeAreaInsets();
  const maps = useMaps();
  const grenades = useGrenades();
  const techniques = useTechniques();
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initialSaved);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const callouts = useCalloutOptions(draft.mapId);

  function change(patch: Partial<Draft>) {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
    setMessage(null);
  }

  useEffect(() => {
    if (Platform.OS !== 'web' || !dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  /** Runs one server action at a time and reports how it went. */
  async function run(action: () => Promise<void>, done: string) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      setMessage({ tone: 'verified', text: done });
      return true;
    } catch (error) {
      logError(error, { action: 'editor' });
      setMessage({ tone: 'danger', text: t('editor.failed') });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function store() {
    await saveDraft(draft);
    setDirty(false);
    setSaved((s) => s ?? { status: 'draft', verification: 'pending', verified_game_build: null });
  }

  const cannotSave = saveProblems(draft);
  const missing = publishProblems(draft);
  const blocked = saved?.status === 'published' ? missing : cannotSave;
  const pickOne = (key: 'startId' | 'landingId' | 'targetId') => (id: string) => change({ [key]: draft[key] === id ? null : id });
  const toggleCoverage = (role: CoverageRole) => (id: string) => {
    const without = draft.coverage.filter((c) => !(c.calloutId === id && c.role === role));
    change({ coverage: without.length < draft.coverage.length ? without : [...draft.coverage, { calloutId: id, role }] });
  };

  return (
    <View style={page.fill}>
      <Stack.Screen options={{ title: t('editor.title') }} />
      <ScrollView style={page.fill} contentContainerStyle={[page.content, { gap: space.l }]} keyboardShouldPersistTaps="handled">
        <Card title={t('editor.basics')}>
          <BilingualField label={t('editor.name')} value={draft.name} onChange={(name) => change({ name })} />
          <Choice
            label={t('editor.map')}
            options={(maps.data ?? []).map((m) => ({ value: m.id, label: m.name }))}
            selected={[draft.mapId]}
            // Callouts belong to one map, so another map starts with none chosen.
            onToggle={(mapId) => mapId !== draft.mapId && change({ mapId, startId: null, landingId: null, targetId: null, points: noPoints(), coverage: [] })}
          />
          <Choice
            label={t('editor.grenade')}
            options={(grenades.data ?? []).map((g) => ({ value: g.id, label: l(g.name) }))}
            selected={[draft.grenadeId]}
            onToggle={(grenadeId) => change({ grenadeId })}
          />
          <Choice
            label={t('editor.side')}
            options={(['t', 'ct'] as const).map((v) => ({ value: v, label: t(`sideLong.${v}`) }))}
            selected={[draft.side]}
            onToggle={(side) => change({ side })}
          />
          <Choice
            label={t('editor.site')}
            options={(['a', 'b'] as const).map((v) => ({ value: v, label: t(`site.${v}`) }))}
            selected={draft.bombsite ? [draft.bombsite] : []}
            onToggle={(site) => change({ bombsite: draft.bombsite === site ? null : site })}
          />
          <Choice
            label={t('lineup.difficulty')}
            options={(['easy', 'medium', 'hard'] as const).map((v) => ({ value: v, label: t(`difficulty.${v}`) }))}
            selected={[draft.difficulty]}
            onToggle={(difficulty) => change({ difficulty })}
          />
          <BilingualField label={t('editor.description')} multiline value={draft.description} onChange={(description) => change({ description })} />
          <BilingualField label={t('lineup.tip')} multiline value={draft.tip} onChange={(tip) => change({ tip })} />
        </Card>

        <Card title={t('lineupTabs.callouts')} hint={t('editor.calloutsHint')}>
          <Choice label={t('callouts.start')} options={callouts} selected={draft.startId ? [draft.startId] : []} onToggle={pickOne('startId')} />
          <Choice label={t('callouts.landing')} options={callouts} selected={draft.landingId ? [draft.landingId] : []} onToggle={pickOne('landingId')} />
          <Choice label={t('callouts.target')} options={callouts} selected={draft.targetId ? [draft.targetId] : []} onToggle={pickOne('targetId')} />
          {(['primary', 'secondary', 'blocks'] as const).map((role) => (
            <Choice
              key={role}
              label={t(`callouts.${role}`)}
              options={callouts}
              selected={draft.coverage.filter((c) => c.role === role).map((c) => c.calloutId)}
              onToggle={toggleCoverage(role)}
            />
          ))}
          <NewCallout mapId={draft.mapId} />
          <PointPicker draft={draft} onChange={(points) => change({ points })} />
        </Card>

        {draft.throws.map((value, index) => (
          <ThrowEditor
            key={value.key}
            value={value}
            index={index}
            onChange={(next) => change({ throws: draft.throws.map((x) => (x.key === next.key ? next : x)) })}
            onRemove={() => change({ throws: draft.throws.filter((x) => x.key !== value.key) })}
          />
        ))}
        <Button
          kind="secondary"
          label={draft.throws.length === 0 ? t('editor.addThrow') : t('editor.addOtherThrow')}
          onPress={() => {
            const technique = techniques.data?.find((x) => x.slug === 'jump-throw') ?? techniques.data?.[0];
            if (!technique) return;
            change({
              throws: [
                ...draft.throws,
                {
                  key: randomUUID(), techniqueId: technique.id, techniqueSlug: technique.slug, timing: emptyText(),
                  actions: presetActions(technique.slug, randomUUID),
                },
              ],
            });
          }}
        />

        {draft.steps.map((step, index) => (
          <StageEditor
            key={index < 4 ? step.stage : `extra-${index}`}
            lineupId={draft.id}
            number={index + 1}
            step={step}
            // An upload may finish after other edits, so this builds on the newest draft.
            onChange={(next) => {
              setDraft((d) => ({ ...d, steps: d.steps.map((s, i) => (i === index ? next : s)) }));
              setDirty(true);
              setMessage(null);
            }}
            onRemove={step.stage === 'extra' ? () => change({ steps: draft.steps.filter((_, i) => i !== index) }) : undefined}
          />
        ))}
        <Button
          kind="secondary"
          label={t('editor.addStep')}
          onPress={() => change({ steps: [...draft.steps, { stage: 'extra', instruction: emptyText(), screenshots: [] }] })}
        />

        <VideoEditor videos={draft.videos} onChange={(videos) => change({ videos })} />

        <Publishing
          draft={draft}
          saved={saved}
          missing={missing}
          busy={busy}
          dirty={dirty}
          onPublish={() =>
            void run(async () => {
              await store();
              await setStatus(draft.id, 'published');
              setSaved((s) => s && { ...s, status: 'published' });
            }, t('editor.published'))
          }
          onHide={() =>
            void run(async () => {
              await setStatus(draft.id, 'archived');
              setSaved((s) => s && { ...s, status: 'archived' });
            }, t('editor.hidden'))
          }
          onVerify={(status, build, notes) =>
            void run(async () => {
              await setVerification(draft.id, status, build, notes);
              setSaved((s) => s && { ...s, verification: status, verified_game_build: status === 'verified' ? build : s.verified_game_build });
            }, t('editor.verificationSaved'))
          }
          onDelete={() =>
            void run(async () => {
              if (saved) await deleteLineup(draft.id);
              setDirty(false);
            }, '').then((ok) => ok && router.dismissTo('/editor'))
          }
        />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.m) }]}>
        <View style={styles.footerInner}>
          <View style={styles.message} accessibilityLiveRegion="polite">
            {message ? (
              <Txt variant="small" tone={message.tone}>{message.text}</Txt>
            ) : blocked.length > 0 && dirty ? (
              <Txt variant="small" tone="warning">{t(`editor.problem.${blocked[0] ?? 'name'}`)}</Txt>
            ) : (
              <Txt variant="small" tone="muted">{dirty ? t('editor.unsaved') : t('editor.allSaved')}</Txt>
            )}
          </View>
          <Button
            label={busy ? t('editor.saving') : t('lineup.save')}
            disabled={busy || !dirty || blocked.length > 0}
            onPress={() => void run(store, t('editor.savedNow'))}
          />
        </View>
      </View>
    </View>
  );
}

type PublishingProps = {
  draft: Draft;
  saved: Saved | null;
  missing: ReturnType<typeof publishProblems>;
  busy: boolean;
  dirty: boolean;
  onPublish: () => void;
  onHide: () => void;
  onVerify: (status: Exclude<Verification, 'demo'>, build: string, notes: string) => void;
  onDelete: () => void;
};

function Publishing({ draft, saved, missing, busy, dirty, onPublish, onHide, onVerify, onDelete }: PublishingProps) {
  const { t } = useText();
  const [build, setBuild] = useState('');
  const [notes, setNotes] = useState('');
  const [confirming, setConfirming] = useState(false);
  const isPublic = saved?.status === 'published';

  return (
    <>
      <Card title={t('editor.publishing')} hint={isPublic ? t('editor.isPublic') : t('editor.isPrivate')}>
        {missing.length > 0 && (
          <View>
            <Txt variant="strong">{t('editor.missing')}</Txt>
            {missing.map((p) => (
              <Txt key={p} tone="muted">{`• ${t(`editor.problem.${p}`)}`}</Txt>
            ))}
          </View>
        )}
        {draft.steps.some((s) => s.screenshots.length === 0) && <Txt variant="small" tone="warning">{t('editor.noPictures')}</Txt>}
        {!isTranslated(draft) && <Txt variant="small" tone="warning">{t('editor.notTranslated')}</Txt>}
        {isPublic ? (
          <>
            <Button kind="secondary" label={t('editor.view')} onPress={() => router.push({ pathname: '/lineup/[id]', params: { id: draft.id } })} />
            <Button kind="secondary" label={t('editor.hide')} disabled={busy} onPress={onHide} />
          </>
        ) : (
          <Button label={t('editor.publish')} disabled={busy || missing.length > 0} onPress={onPublish} />
        )}
      </Card>

      {saved && (
        <Card title={t('editor.verification')} hint={t('editor.verificationHint')}>
          <View style={styles.tag}>
            <VerificationTag value={saved.verification} />
          </View>
          <Field label={t('editor.build')} value={build} maxLength={40} onChange={setBuild} />
          <Field label={t('editor.notes')} value={notes} multiline onChange={setNotes} />
          {dirty && <Txt variant="small" tone="warning">{t('editor.saveFirst')}</Txt>}
          <Button label={t('editor.verify')} disabled={busy || dirty || build.trim() === ''} onPress={() => onVerify('verified', build.trim(), notes.trim())} />
          <View style={styles.row}>
            <Button grow kind="secondary" label={t('verification.needs_retesting')} disabled={busy} onPress={() => onVerify('needs_retesting', '', notes.trim())} />
            <Button grow kind="secondary" label={t('verification.outdated')} disabled={busy} onPress={() => onVerify('outdated', '', notes.trim())} />
          </View>
        </Card>
      )}

      {confirming ? (
        <Card title={t('editor.deleteAsk')} hint={t('editor.deleteHint')}>
          <View style={styles.row}>
            <Button grow kind="secondary" label={t('editor.deleteYes')} disabled={busy} onPress={onDelete} />
            <Button grow label={t('editor.cancel')} onPress={() => setConfirming(false)} />
          </View>
        </Card>
      ) : (
        <Button kind="secondary" label={t('editor.delete')} onPress={() => setConfirming(true)} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  footer: { borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.bg, paddingTop: space.m, paddingHorizontal: space.l },
  footerInner: { flexDirection: 'row', alignItems: 'center', gap: space.m, width: '100%', maxWidth: maxContentWidth - space.l * 2, alignSelf: 'center' },
  message: { flex: 1 },
  row: { flexDirection: 'row', gap: space.s },
  tag: { flexDirection: 'row' },
});
