import type { Side, Verification } from '@cs2/domain';
import { StyleSheet, View } from 'react-native';

import { useText } from '@/i18n';
import { Txt } from '@/ui/text';
import { color, radius, space } from '@/ui/tokens';

export function SideTag({ side }: { side: Side }) {
  const { t } = useText();
  return (
    <View style={[styles.tag, { borderColor: color[side] }]}>
      <Txt variant="tag" tone={side}>
        {t(`side.${side}`)}
      </Txt>
    </View>
  );
}

export function VerificationTag({ value }: { value: Verification }) {
  const { t } = useText();
  const verified = value === 'verified';
  return (
    <View
      style={[
        styles.tag,
        verified && styles.verified,
        value === 'demo' && styles.demo,
        value === 'outdated' && { borderColor: color.warning },
      ]}
    >
      <Txt variant="tag" tone={verified ? 'onAccent' : value === 'outdated' ? 'warning' : 'muted'}>
        {t(`verification.${value}`)}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: radius.tag,
    paddingHorizontal: 6,
    paddingVertical: 1,
    minWidth: 26,
    alignItems: 'center',
    marginRight: space.xs,
  },
  verified: { backgroundColor: color.accent, borderColor: color.accent },
  demo: { borderStyle: 'dashed', borderColor: color.muted },
});
