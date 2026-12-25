import { youtubeId, type DraftVideo } from '@cs2/domain';
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useText } from '@/i18n';
import { logError } from '@/lib/log';
import { Button, Chip } from '@/ui/controls';
import { Field } from '@/ui/field';
import { Txt } from '@/ui/text';
import { color, space } from '@/ui/tokens';

import { lookUpVideo } from '../api';
import { Card } from './inputs';

type Props = { videos: DraftVideo[]; onChange: (videos: DraftVideo[]) => void };

export function VideoEditor({ videos, onChange }: Props) {
  const { t } = useText();
  const replace = (next: DraftVideo) => onChange(videos.map((v) => (v.key === next.key ? next : v)));
  return (
    <Card title={t('lineupTabs.video')} hint={t('editor.videoHint')}>
      {videos.map((video) => (
        <VideoFields
          key={video.key}
          video={video}
          onChange={replace}
          onRemove={() => onChange(videos.filter((v) => v.key !== video.key))}
        />
      ))}
      <Button
        kind="secondary"
        label={t('editor.addVideo')}
        onPress={() => onChange([...videos, { key: randomUUID(), url: '', title: '', creator: '', start: 0, embed: false }])}
      />
    </Card>
  );
}

type FieldsProps = { video: DraftVideo; onChange: (video: DraftVideo) => void; onRemove: () => void };

function VideoFields({ video, onChange, onRemove }: FieldsProps) {
  const { t } = useText();
  const [note, setNote] = useState<string | null>(null);
  const isYoutube = youtubeId(video.url.trim()) !== null;

  async function fill() {
    if (!isYoutube) return setNote(null);
    try {
      const info = await lookUpVideo(video.url.trim());
      // YouTube answers only for videos whose creator allows embedding.
      if (info) onChange({ ...video, title: info.title, creator: info.creator, embed: true });
      setNote(info ? null : t('editor.videoNotFound'));
    } catch (error) {
      logError(error, { action: 'look up video' });
      setNote(t('editor.videoNotFound'));
    }
  }

  return (
    <View style={styles.video}>
      <Field label={t('editor.videoUrl')} kind="url" value={video.url} onChange={(url) => onChange({ ...video, url })} onBlur={() => void fill()} />
      {note && <Txt variant="small" tone="warning">{note}</Txt>}
      <Field label={t('editor.videoTitle')} value={video.title} maxLength={200} onChange={(title) => onChange({ ...video, title })} />
      <Field label={t('editor.videoCreator')} value={video.creator} maxLength={120} onChange={(creator) => onChange({ ...video, creator })} />
      <Field
        label={t('editor.videoStart')}
        kind="number"
        maxLength={5}
        value={String(video.start)}
        onChange={(text) => onChange({ ...video, start: Number(text.replace(/\D/g, '')) || 0 })}
      />
      <View style={styles.row}>
        {isYoutube && (
          <Chip label={t('editor.videoEmbed')} selected={video.embed} onPress={() => onChange({ ...video, embed: !video.embed })} />
        )}
        <Chip label={t('editor.remove')} selected={false} onPress={onRemove} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  video: { gap: space.s, paddingBottom: space.l, borderBottomWidth: 1, borderBottomColor: color.line },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
