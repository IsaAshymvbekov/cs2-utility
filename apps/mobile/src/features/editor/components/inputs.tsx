import type { DraftText } from '@cs2/domain';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useText } from '@/i18n';
import { logError } from '@/lib/log';
import { Button, Chip } from '@/ui/controls';
import { Field } from '@/ui/field';
import { Txt } from '@/ui/text';
import { color, radius, space } from '@/ui/tokens';

import { addCallout, useCallouts } from '../api';

export function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <View>
        <Txt variant="heading">{title}</Txt>
        {hint && <Txt variant="small" tone="muted">{hint}</Txt>}
      </View>
      {children}
    </View>
  );
}

type TextProps = { label: string; value: DraftText; onChange: (value: DraftText) => void; multiline?: boolean };

/** The same text in both languages. One is enough to save. */
export function BilingualField({ label, value, onChange, multiline }: TextProps) {
  return (
    <View style={styles.pair}>
      <Field label={`${label} (RU)`} value={value.ru} multiline={multiline} onChange={(ru) => onChange({ ...value, ru })} />
      <Field label={`${label} (EN)`} value={value.en} multiline={multiline} onChange={(en) => onChange({ ...value, en })} />
    </View>
  );
}

type ChoiceProps<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  selected: T[];
  onToggle: (value: T) => void;
};

export function Choice<T extends string>({ label, options, selected, onToggle }: ChoiceProps<T>) {
  return (
    <View style={styles.group}>
      <Txt variant="small" tone="muted">{label}</Txt>
      <View style={styles.wrap}>
        {options.map((o) => (
          <Chip key={o.value} label={o.label} selected={selected.includes(o.value)} onPress={() => onToggle(o.value)} />
        ))}
      </View>
    </View>
  );
}

/** Adds a missing callout without leaving the form. */
export function NewCallout({ mapId }: { mapId: string }) {
  const { t } = useText();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState<DraftText>({ ru: '', en: '' });
  const [failed, setFailed] = useState(false);

  async function add() {
    if (!name.ru.trim() && !name.en.trim()) return;
    try {
      await addCallout(mapId, name);
      setName({ ru: '', en: '' });
      setOpen(false);
      setFailed(false);
    } catch (error) {
      logError(error, { action: 'add callout' });
      setFailed(true);
    }
  }

  if (!open) return <Button kind="secondary" label={t('editor.newCallout')} onPress={() => setOpen(true)} />;
  return (
    <View style={styles.group}>
      <BilingualField label={t('editor.calloutName')} value={name} onChange={setName} />
      {failed && <Txt tone="danger">{t('editor.failed')}</Txt>}
      <View style={styles.row}>
        <Button grow label={t('editor.add')} onPress={() => void add()} />
        <Button grow kind="secondary" label={t('editor.cancel')} onPress={() => setOpen(false)} />
      </View>
    </View>
  );
}

export function useCalloutOptions(mapId: string) {
  const { l } = useText();
  const callouts = useCallouts(mapId);
  return (callouts.data ?? []).map((c) => ({ value: c.id, label: l(c.name) }));
}

const styles = StyleSheet.create({
  card: { gap: space.l, padding: space.l, borderRadius: radius.card, backgroundColor: color.card },
  pair: { gap: space.s },
  group: { gap: space.s },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  row: { flexDirection: 'row', gap: space.s },
});
