import { Text, type TextProps, type TextStyle } from 'react-native';

import { color, font } from './tokens';

const variants = {
  display: { fontFamily: font.bold, fontSize: 32, lineHeight: 38 },
  title: { fontFamily: font.bold, fontSize: 24, lineHeight: 30 },
  heading: { fontFamily: font.bold, fontSize: 18, lineHeight: 24 },
  practice: { fontFamily: font.body, fontSize: 21, lineHeight: 30 },
  step: { fontFamily: font.body, fontSize: 17, lineHeight: 25 },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 22 },
  strong: { fontFamily: font.strong, fontSize: 15, lineHeight: 21 },
  small: { fontFamily: font.body, fontSize: 13, lineHeight: 18 },
  tag: { fontFamily: font.strong, fontSize: 12, lineHeight: 16 },
} satisfies Record<string, TextStyle>;

type Props = TextProps & {
  variant?: keyof typeof variants;
  tone?: 'text' | 'muted' | 'accent' | 'onAccent' | 't' | 'ct' | 'warning' | 'verified' | 'danger';
};

export function Txt({ variant = 'body', tone = 'text', style, ...rest }: Props) {
  const isHeading = variant === 'display' || variant === 'title' || variant === 'heading';
  return (
    <Text
      accessibilityRole={isHeading ? 'header' : undefined}
      // Large headings stop growing earlier so they never push content off small screens.
      maxFontSizeMultiplier={isHeading ? 1.3 : 1.8}
      style={[variants[variant], { color: color[tone] }, style]}
      {...rest}
    />
  );
}
