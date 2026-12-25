import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { color, font, radius, space, touch } from './tokens';

type Props = { value: string; onChange: (text: string) => void; label: string; clearLabel?: string };

export function SearchField({ value, onChange, label, clearLabel = 'Clear' }: Props) {
  return (
    <View style={styles.box}>
      <Ionicons name="search" size={18} color={color.muted} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={label}
        accessibilityLabel={label}
        placeholderTextColor={color.muted}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        maxLength={80}
        maxFontSizeMultiplier={1.5}
        style={styles.input}
      />
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel={clearLabel} hitSlop={12} onPress={() => onChange('')}>
          <Ionicons name="close-circle" size={18} color={color.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingHorizontal: space.m,
    borderRadius: radius.card,
    backgroundColor: color.card,
  },
  input: { flex: 1, minWidth: 0, color: color.text, fontFamily: font.body, fontSize: 16, paddingVertical: space.m },
});
