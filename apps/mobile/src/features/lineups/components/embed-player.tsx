import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

export function EmbedPlayer({ uri }: { uri: string; title: string }) {
  return (
    <View style={styles.frame}>
      <WebView
        // YouTube refuses players that do not say which page they are on.
        source={{ uri, headers: { Referer: 'https://isaashymvbekov.github.io/cs2-utility/' } }}
        allowsInlineMediaPlayback
        allowsFullscreenVideo
        originWhitelist={['https://*']}
      />
    </View>
  );
}

const styles = StyleSheet.create({ frame: { width: '100%', aspectRatio: 16 / 9 } });
