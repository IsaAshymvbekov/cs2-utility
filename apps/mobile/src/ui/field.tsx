import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Txt } from './text';
import { color, font, radius, space, touch } from './tokens';

type Props = {
  label: string;
  value: string;
  onChange: (text: string) => void;
  kind?: 'text' | 'email' | 'password' | 'url' | 'number';
  multiline?: boolean;
  maxLength?: number;
  onBlur?: () => void;
  onSubmit?: () => void;
};

const kinds: Record<NonNullable<Props['kind']>, TextInputProps> = {
  text: {},
  email: { inputMode: 'email', autoCapitalize: 'none', autoComplete: 'email', autoCorrect: false },
  password: { secureTextEntry: true, autoCapitalize: 'none', autoComplete: 'current-password', autoCorrect: false },
  url: { inputMode: 'url', autoCapitalize: 'none', autoCorrect: false },
  number: { inputMode: 'numeric' },
};

export function Field({ label, value, onChange, kind = 'text', multiline, maxLength = 500, onBlur, onSubmit }: Props) {
  return (
    <View style={styles.wrap}>
      <Txt variant="small" tone="muted">{label}</Txt>
      <TextInput
        value={value}
        onChangeText={onChange}
        onBlur={onBlur}
        onSubmitEditing={onSubmit}
        multiline={multiline}
        maxLength={maxLength}
        accessibilityLabel={label}
        style={[styles.input, multiline && styles.multiline]}
        {...kinds[kind]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  input: {
    minHeight: touch,
    minWidth: 0,
    paddingHorizontal: space.m,
    paddingVertical: space.m,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.card,
    color: color.text,
    fontFamily: font.body,
    fontSize: 16,
  },
  multiline: { minHeight: 76, textAlignVertical: 'top' },
});
