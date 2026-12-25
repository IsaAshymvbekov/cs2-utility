import { Pressable, StyleSheet, View } from 'react-native';

import { Txt } from './text';
import { color, touch } from './tokens';

type Props<T extends string> = { value: T; onChange: (value: T) => void; items: { value: T; label: string }[] };

export function TabStrip<T extends string>({ value, onChange, items }: Props<T>) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <Pressable
            key={item.value}
            accessibilityRole="tab"
            aria-selected={selected}
            onPress={() => onChange(item.value)}
            style={[styles.tab, selected && styles.selected]}
          >
            <Txt variant="strong" tone={selected ? 'accent' : 'muted'} numberOfLines={1}>
              {item.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: color.line },
  tab: {
    flexGrow: 1,
    minHeight: touch,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  selected: { borderBottomColor: color.accent },
});
