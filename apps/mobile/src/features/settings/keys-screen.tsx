import { bindingConflict, defaultBindings, keyboardInputs, keyLabel, keyName, type KeyboardInput } from '@cs2/domain';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useText } from '@/i18n';
import { useDevice } from '@/lib/device-store';
import { Button } from '@/ui/controls';
import { page } from '@/ui/layout';
import { Txt } from '@/ui/text';
import { color, font, radius, space, touch } from '@/ui/tokens';

/** Which keys the player uses in game, so instructions show their own layout. */
export function KeysScreen() {
  const { t } = useText();
  const reset = useDevice((s) => s.resetKeyBindings);
  const [version, setVersion] = useState(0);
  return (
    <ScrollView style={page.fill} contentContainerStyle={[page.content, { gap: space.l }]} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: t('keys.settings') }} />
      <Txt tone="muted">{t('keys.settingsHint')}</Txt>
      <View style={styles.list}>
        {keyboardInputs.map((input) => (
          <KeyField key={`${input}-${version}`} input={input} />
        ))}
      </View>
      <Button
        kind="secondary"
        label={t('keys.reset')}
        onPress={() => {
          reset();
          setVersion(version + 1);
        }}
      />
    </ScrollView>
  );
}

function KeyField({ input }: { input: KeyboardInput }) {
  const { t } = useText();
  const bindings = useDevice((s) => s.keyBindings);
  const setKeyBinding = useDevice((s) => s.setKeyBinding);
  const [text, setText] = useState(keyLabel(input, bindings));
  const conflict = bindingConflict(input, keyLabel(input, bindings), bindings);

  function save() {
    const parsed = keyName.safeParse(text);
    const value = parsed.success ? parsed.data : defaultBindings[input];
    // Single letters read as keys when capitalised.
    const shown = value.length === 1 ? value.toUpperCase() : value;
    setKeyBinding(input, shown);
    setText(shown);
  }

  return (
    <View style={styles.row}>
      <View style={styles.name}>
        <Txt variant="strong">{t(`keys.input.${input}`)}</Txt>
        {conflict && (
          <Txt variant="small" tone="warning">{t('keys.conflict', { name: t(`keys.input.${conflict}`) })}</Txt>
        )}
      </View>
      <TextInput
        value={text}
        onChangeText={setText}
        onBlur={save}
        onSubmitEditing={save}
        maxLength={10}
        selectTextOnFocus
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="done"
        accessibilityLabel={t(`keys.input.${input}`)}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { borderRadius: radius.card, backgroundColor: color.card, paddingHorizontal: space.l },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 64 },
  name: { flex: 1 },
  input: {
    width: 104,
    minHeight: touch,
    textAlign: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderBottomWidth: 4,
    borderColor: color.keyEdge,
    backgroundColor: color.raised,
    color: color.text,
    fontFamily: font.strong,
    fontSize: 16,
  },
});
