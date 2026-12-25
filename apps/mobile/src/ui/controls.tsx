import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Txt } from './text';
import { color, radius, space, touch } from './tokens';

type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary';
  icon?: ReactNode;
  selected?: boolean;
  disabled?: boolean;
  grow?: boolean;
};

export function Button({ label, onPress, kind = 'primary', icon, selected, disabled, grow }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === 'primary' ? styles.primary : styles.secondary,
        grow && styles.grow,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {icon}
      <Txt variant="strong" tone={kind === 'primary' ? 'onAccent' : 'text'}>
        {label}
      </Txt>
    </Pressable>
  );
}

type IconButtonProps = { icon: keyof typeof Ionicons.glyphMap; label: string; selected?: boolean; onPress: () => void };

export function IconButton({ icon, label, selected, onPress }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={24} color={selected ? color.accent : color.text} />
    </Pressable>
  );
}

type ChipProps = { label: string; selected: boolean; onPress: () => void; icon?: ReactNode };

export function Chip({ label, selected, onPress, icon }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={{ top: 5, bottom: 5 }}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && styles.pressed]}
    >
      {icon}
      <Txt variant="tag" tone={selected ? 'text' : 'muted'}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** One horizontally scrolling line of chips that bleeds to the screen edge. */
export function ChipRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.row}
      contentContainerStyle={styles.rowContent}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function ChipDivider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  button: {
    minHeight: touch,
    paddingHorizontal: space.l,
    borderRadius: radius.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s,
  },
  iconButton: { width: touch, height: touch, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: color.accent },
  secondary: { backgroundColor: color.raised },
  grow: { flex: 1 },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
  chip: {
    height: 38,
    paddingHorizontal: space.m,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipOn: { borderColor: color.accent, backgroundColor: color.raised },
  row: { flexGrow: 0, marginHorizontal: -space.l },
  rowContent: { paddingHorizontal: space.l, gap: space.s, alignItems: 'center', paddingVertical: 2 },
  divider: { width: 1, height: 20, backgroundColor: color.line, marginHorizontal: space.xs },
});
