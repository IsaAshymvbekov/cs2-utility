import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from './controls';
import { Txt } from './text';
import { color, maxContentWidth, space } from './tokens';

export const page = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.bg },
  content: {
    padding: space.l,
    paddingBottom: space.xxl,
    gap: space.xl,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
});

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Txt variant="heading">{title}</Txt>
      {children}
    </View>
  );
}

type NoticeProps = { title: string; hint?: string; action?: { label: string; onPress: () => void } };

/** Empty and error states share one layout. */
export function Notice({ title, hint, action }: NoticeProps) {
  return (
    <View style={styles.notice}>
      <Txt variant="heading">{title}</Txt>
      {hint ? <Txt tone="muted">{hint}</Txt> : null}
      {action ? (
        <View style={styles.noticeAction}>
          <Button kind="secondary" {...action} />
        </View>
      ) : null}
    </View>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <View style={styles.loading} accessibilityLabel={label} accessibilityRole="progressbar">
      <ActivityIndicator color={color.muted} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.m },
  notice: { paddingVertical: space.xl, gap: space.s, alignItems: 'flex-start' },
  noticeAction: { marginTop: space.s },
  loading: { paddingVertical: space.xxl, alignItems: 'center' },
});
