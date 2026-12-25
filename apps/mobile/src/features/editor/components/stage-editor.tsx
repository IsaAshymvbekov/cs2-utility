import type { Annotation, DraftShot, DraftStep } from '@cs2/domain';
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { StageImage } from '@/features/lineups/components/stage-image';
import { useText } from '@/i18n';
import { logError } from '@/lib/log';
import { Button, Chip } from '@/ui/controls';
import { Txt } from '@/ui/text';
import { radius, space } from '@/ui/tokens';

import { pickAndUpload } from '../api';
import { BilingualField, Card } from './inputs';

type Props = { lineupId: string; number: number; step: DraftStep; onChange: (step: DraftStep) => void; onRemove?: () => void };

export function StageEditor({ lineupId, number, step, onChange, onRemove }: Props) {
  const { t } = useText();
  const [upload, setUpload] = useState<'idle' | 'busy' | 'failed'>('idle');

  async function addPicture() {
    setUpload('busy');
    try {
      const path = await pickAndUpload(lineupId);
      if (path) onChange({ ...step, screenshots: [...step.screenshots, { key: randomUUID(), storage_path: path, annotations: [] }] });
      setUpload('idle');
    } catch (error) {
      logError(error, { action: 'upload picture' });
      setUpload('failed');
    }
  }

  return (
    <Card title={`${number}. ${t(`stage.${step.stage}`)}`} hint={t(`editor.stageHint.${step.stage}`)}>
      <BilingualField
        label={t('editor.instruction')}
        value={step.instruction}
        multiline
        onChange={(instruction) => onChange({ ...step, instruction })}
      />
      {step.screenshots.map((shot, i) => (
        <PictureEditor
          key={shot.key}
          shot={shot}
          label={`${t(`stage.${step.stage}`)} ${i + 1}`}
          onChange={(next) => onChange({ ...step, screenshots: step.screenshots.map((s) => (s.key === shot.key ? next : s)) })}
          onRemove={() => onChange({ ...step, screenshots: step.screenshots.filter((s) => s.key !== shot.key) })}
        />
      ))}
      <Button
        kind="secondary"
        disabled={upload === 'busy'}
        label={upload === 'busy' ? t('editor.uploading') : step.screenshots.length > 0 ? t('editor.addMorePictures') : t('editor.addPicture')}
        onPress={() => void addPicture()}
      />
      {upload === 'failed' && <Txt tone="danger">{t('editor.uploadFailed')}</Txt>}
      {onRemove && <Button kind="secondary" label={t('editor.removeStep')} onPress={onRemove} />}
    </Card>
  );
}

/** Browsers report a tap as offsetX/offsetY, phones as locationX/locationY. */
function tapPoint({ nativeEvent }: GestureResponderEvent): [number, number] {
  const e = nativeEvent as Partial<{ locationX: number; locationY: number; offsetX: number; offsetY: number }>;
  return [e.locationX ?? e.offsetX ?? NaN, e.locationY ?? e.offsetY ?? NaN];
}

type Tool = 'aim' | 'circle' | 'arrow';
type PictureProps = { shot: DraftShot; label: string; onChange: (shot: DraftShot) => void; onRemove: () => void };

/** Tap the picture to place marks. An arrow takes two taps: tail, then tip. */
function PictureEditor({ shot, label, onChange, onRemove }: PictureProps) {
  const { t } = useText();
  const [tool, setTool] = useState<Tool>('aim');
  const [size, setSize] = useState({ width: 1, height: 1 });
  const [tail, setTail] = useState<{ x: number; y: number } | null>(null);
  const add = (...marks: Annotation[]) => onChange({ ...shot, annotations: [...shot.annotations, ...marks] });

  function place(px: number, py: number) {
    if (!Number.isFinite(px) || !Number.isFinite(py)) return;
    const clamp = (v: number) => Math.min(1, Math.max(0, Math.round(v * 1000) / 1000));
    const x = clamp(px / size.width);
    const y = clamp(py / size.height);
    if (tool === 'aim') add({ type: 'circle', x, y, r: 0.05 }, { type: 'crosshair', x, y });
    if (tool === 'circle') add({ type: 'circle', x, y, r: 0.07 });
    if (tool === 'arrow') {
      if (tail) add({ type: 'arrow', x: tail.x, y: tail.y, x2: x, y2: y });
      setTail(tail ? null : { x, y });
    }
  }

  // The tail is shown as a small dot until the tip is placed.
  const marks: Annotation[] = tail ? [...shot.annotations, { type: 'circle', x: tail.x, y: tail.y, r: 0.01 }] : shot.annotations;
  // "Aim" adds a circle and a cross together, so they are undone together.
  const last = shot.annotations.at(-1);
  const undo = () => onChange({ ...shot, annotations: shot.annotations.slice(0, last?.type === 'crosshair' ? -2 : -1) });

  return (
    <View style={styles.picture}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('editor.placeMark', { name: label })}
        onLayout={(e) => setSize(e.nativeEvent.layout)}
        onPress={(e) => place(...tapPoint(e))}
        style={styles.image}
      >
        <View style={{ pointerEvents: 'none' }}>
          <StageImage
            shot={{
              id: shot.key, sort_order: 0, storage_path: shot.storage_path, description: { en: label },
              annotations: marks, verification: 'pending', blurhash: null,
            }}
          />
        </View>
      </Pressable>
      <Txt variant="small" tone="muted">{tail ? t('editor.arrowTip') : t('editor.markHint')}</Txt>
      <View style={styles.tools}>
        {(['aim', 'circle', 'arrow'] as const).map((value) => (
          <Chip
            key={value}
            label={t(`editor.tool.${value}`)}
            selected={tool === value}
            onPress={() => {
              setTool(value);
              setTail(null);
            }}
          />
        ))}
        {shot.annotations.length > 0 && <Chip label={t('editor.undo')} selected={false} onPress={undo} />}
        <Chip label={t('editor.removePicture')} selected={false} onPress={onRemove} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  picture: { gap: space.s },
  image: { borderRadius: radius.card, overflow: 'hidden' },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
