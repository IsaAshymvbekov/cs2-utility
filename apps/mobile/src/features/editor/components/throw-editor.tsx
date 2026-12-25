import {
  describeMovement, isMouse, keyLabel, presetActions, renumber, throwInput, toggleTogether,
  type DraftAction, type DraftThrow, type ThrowInput,
} from '@cs2/domain';
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThrowSequence } from '@/features/lineups/components/throw-sequence';
import { useText } from '@/i18n';
import { useDevice } from '@/lib/device-store';
import { Button, Chip } from '@/ui/controls';
import { Txt } from '@/ui/text';
import { color, space } from '@/ui/tokens';

import { useTechniques } from '../api';
import { BilingualField, Card, Choice } from './inputs';

type Props = { value: DraftThrow; index: number; onChange: (value: DraftThrow) => void; onRemove: () => void };

export function ThrowEditor({ value, index, onChange, onRemove }: Props) {
  const { t, l } = useText();
  const techniques = useTechniques();
  const technique = techniques.data?.find((x) => x.id === value.techniqueId);
  const setActions = (actions: DraftAction[]) => onChange({ ...value, actions });

  return (
    <Card title={index === 0 ? t('editor.mainThrow') : t('editor.otherThrow', { n: index + 1 })} hint={t('editor.throwHint')}>
      <Choice
        label={t('lineup.throw')}
        options={(techniques.data ?? []).map((x) => ({ value: x.id, label: l(x.name) }))}
        selected={[value.techniqueId]}
        onToggle={(id) => {
          const next = techniques.data?.find((x) => x.id === id);
          // Choosing the same technique again must not wipe a corrected sequence.
          if (!next || id === value.techniqueId) return;
          onChange({ ...value, techniqueId: id, techniqueSlug: next.slug, actions: presetActions(next.slug, randomUUID) });
        }}
      />
      <ActionList actions={value.actions} onChange={setActions} />
      {technique && value.actions.length > 0 && (
        <View style={styles.preview}>
          <Txt variant="small" tone="muted">{t('editor.preview')}</Txt>
          <ThrowSequence
            variant={{
              id: value.key, position: index + 1, technique: { slug: technique.slug, name: technique.name },
              ...describeMovement(value.actions), requires_jump: false, requires_crouch: false, release_timing: null, note: null,
              actions: value.actions.map((a, i) => ({ id: a.key, beat: a.beat, sort_order: i, input: a.input, action: a.action, delay_ms: null })),
            }}
          />
        </View>
      )}
      <BilingualField label={t('keys.timing')} value={value.timing} onChange={(timing) => onChange({ ...value, timing })} />
      <Button kind="secondary" label={t('editor.removeThrow')} onPress={onRemove} />
    </Card>
  );
}

function ActionList({ actions, onChange }: { actions: DraftAction[]; onChange: (actions: DraftAction[]) => void }) {
  const { t } = useText();
  const bindings = useDevice((s) => s.keyBindings);
  const [kind, setKind] = useState<DraftAction['action']>('hold');
  const name = (input: ThrowInput) => (isMouse(input) ? t(`editor.mouse.${input}`) : keyLabel(input, bindings));

  return (
    <View style={styles.list}>
      {actions.map((a, i) => {
        const together = i > 0 && actions[i - 1]?.beat === a.beat;
        return (
          <View key={a.key} style={styles.action}>
            <Txt variant="strong" style={styles.actionText}>{`${a.beat}. ${t(`keys.${a.action}`)}: ${name(a.input)}`}</Txt>
            {i > 0 && <Chip label={t('editor.together')} selected={together} onPress={() => onChange(toggleTogether(actions, i))} />}
            <Chip label={t('editor.remove')} selected={false} onPress={() => onChange(renumber(actions.filter((x) => x.key !== a.key)))} />
          </View>
        );
      })}
      <Choice
        label={t('editor.addAction')}
        options={(['hold', 'press', 'release'] as const).map((v) => ({ value: v, label: t(`keys.${v}`) }))}
        selected={[kind]}
        onToggle={setKind}
      />
      <View style={styles.inputs}>
        {throwInput.options.map((input) => (
          <Chip
            key={input}
            label={`+ ${name(input)}`}
            selected={false}
            onPress={() => onChange([...actions, { key: randomUUID(), beat: (actions.at(-1)?.beat ?? 0) + 1, input, action: kind }])}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.s },
  action: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.s },
  actionText: { flexGrow: 1 },
  inputs: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  preview: { gap: space.s, paddingVertical: space.m, borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.line },
});
