import { youtubeEmbedUrl, youtubeId, type LineupVideo } from '@cs2/domain';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useText } from '@/i18n';
import { logError } from '@/lib/log';
import { Button } from '@/ui/controls';
import { Notice } from '@/ui/layout';
import { Txt } from '@/ui/text';
import { color, radius, space } from '@/ui/tokens';

import { EmbedPlayer } from './embed-player';

export function VideoList({ videos }: { videos: LineupVideo[] }) {
  const { t } = useText();
  if (videos.length === 0) return <Notice title={t('video.none')} hint={t('video.noneHint')} />;
  return (
    <View style={styles.list}>
      {videos.map((video) => (
        <VideoCard key={video.id} video={video} />
      ))}
    </View>
  );
}

/** Plays inside the app only when the creator allows embedding; otherwise links to the original. */
function VideoCard({ video }: { video: LineupVideo }) {
  const { t } = useText();
  const [playing, setPlaying] = useState(false);
  const url = video.original_url;
  const id = url && video.source.permission !== 'link_only' ? youtubeId(url) : null;

  return (
    <View style={styles.card}>
      {id && playing && <EmbedPlayer uri={youtubeEmbedUrl(id, video.start_seconds)} title={video.title} />}
      <View>
        <Txt variant="strong">{video.title}</Txt>
        <Txt variant="small" tone="muted">
          {`${video.source.creator_name}, ${t(`video.platform.${video.source.platform}`)}`}
        </Txt>
      </View>
      <View style={styles.actions}>
        {id && !playing && (
          <Button
            grow
            label={t('video.play')}
            icon={<Ionicons name="play" size={16} color={color.onAccent} />}
            onPress={() => setPlaying(true)}
          />
        )}
        {url && (
          <Button
            grow
            kind="secondary"
            label={t('video.original')}
            icon={<Ionicons name="open-outline" size={16} color={color.text} />}
            onPress={() => {
              Linking.openURL(url).catch((error: unknown) => logError(error, { action: 'open video' }));
            }}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.m },
  card: { gap: space.m, padding: space.m, borderRadius: radius.card, backgroundColor: color.card },
  actions: { flexDirection: 'row', gap: space.s },
});
