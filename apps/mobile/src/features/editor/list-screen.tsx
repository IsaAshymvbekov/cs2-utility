import { randomUUID } from 'expo-crypto';
import { router, Stack } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { VerificationTag } from '@/features/lineups/components/lineup-tags';
import { Loaded } from '@/features/state';
import { useText } from '@/i18n';
import { Button } from '@/ui/controls';
import { GrenadeArt } from '@/ui/grenade-art';
import { Notice, page, Section } from '@/ui/layout';
import { Txt } from '@/ui/text';
import { color, radius, space } from '@/ui/tokens';

import { useEditorList, type EditorItem } from './api';
import { StaffOnly } from './staff-only';

const open = (id: string, isNew = false) =>
  router.push({ pathname: '/editor/[id]', params: isNew ? { id, new: '1' } : { id } });

export function EditorListScreen() {
  return (
    <StaffOnly>
      <EditorList />
    </StaffOnly>
  );
}

function EditorList() {
  const { t } = useText();
  const query = useEditorList(true);
  return (
    <ScrollView style={page.fill} contentContainerStyle={page.content}>
      <Stack.Screen options={{ title: t('editor.title') }} />
      <Button label={t('editor.create')} onPress={() => open(randomUUID(), true)} />
      <Loaded query={query}>
        {(items) =>
          items.length === 0 ? (
            <Notice title={t('editor.empty')} />
          ) : (
            (['draft', 'published', 'archived'] as const).map((status) => {
              const rows = items.filter((i) => i.status === status);
              return rows.length === 0 ? null : (
                <Section key={status} title={`${t(`editor.status.${status}`)}: ${rows.length}`}>
                  <View style={styles.list}>
                    {rows.map((item) => (
                      <Row key={item.id} item={item} />
                    ))}
                  </View>
                </Section>
              );
            })
          )
        }
      </Loaded>
    </ScrollView>
  );
}

function Row({ item }: { item: EditorItem }) {
  const { l } = useText();
  return (
    <Pressable accessibilityRole="link" onPress={() => open(item.id)} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <GrenadeArt slug={item.grenade.slug} size={36} />
      <View style={styles.text}>
        <Txt variant="strong">{l(item.name)}</Txt>
        <Txt variant="small" tone="muted">{item.map.name}</Txt>
      </View>
      <VerificationTag value={item.verification} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.s },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.m, borderRadius: radius.card, backgroundColor: color.card },
  pressed: { backgroundColor: color.raised },
  text: { flex: 1 },
});
