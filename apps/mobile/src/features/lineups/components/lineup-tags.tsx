import type { LineupSummary, Side, Verification } from '@cs2/domain';
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useText } from '@/i18n';
import { GrenadeIcon } from '@/ui/grenade-icon';
import { Txt } from '@/ui/text';
import { color, radius } from '@/ui/tokens';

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

const look = {
  demo: { tone: 'muted', border: color.muted, icon: 'flask-outline' },
  pending: { tone: 'muted', border: color.line, icon: 'time-outline' },
  verified: { tone: 'verified', border: color.verified, icon: 'checkmark-circle' },
  needs_retesting: { tone: 'warning', border: color.warning, icon: 'refresh' },
  outdated: { tone: 'warning', border: color.warning, icon: 'alert-circle-outline' },
  rejected: { tone: 'danger', border: color.danger, icon: 'close-circle-outline' },
} as const satisfies Record<Verification, object>;

/** Green and the check mark belong to "verified" alone. */
export function VerificationTag({ value }: { value: Verification }) {
  const { t } = useText();
  const { tone, border, icon } = look[value];
  return (
    <View style={[styles.tag, { borderColor: border }, value === 'demo' && styles.dashed]}>
      <Ionicons name={icon} size={13} color={color[tone]} />
      <Txt variant="tag" tone={tone}>
        {t(`verification.${value}`)}
      </Txt>
    </View>
  );
}

function Fact({ icon, children, tint }: { icon: ReactNode; children: string; tint?: string }) {
  return (
    <View style={styles.fact}>
      {icon}
      <Txt variant="tag" style={tint ? { color: tint } : undefined}>
        {children}
      </Txt>
    </View>
  );
}

type FactsProps = { lineup: Pick<LineupSummary, 'side' | 'bombsite' | 'difficulty' | 'grenade'> };

export function LineupFacts({ lineup }: FactsProps) {
  const { t, l } = useText();
  return (
    <View style={styles.facts}>
      <Fact icon={<GrenadeIcon slug={lineup.grenade.slug} size={16} />}>{l(lineup.grenade.name)}</Fact>
      <Fact icon={<Ionicons name="people" size={15} color={color[lineup.side]} />} tint={color[lineup.side]}>
        {t(`sideLong.${lineup.side}`)}
      </Fact>
      {lineup.bombsite && (
        <Fact icon={<Ionicons name="location-outline" size={15} color={color.text} />}>{t(`site.${lineup.bombsite}`)}</Fact>
      )}
      <Fact icon={<Ionicons name="stats-chart" size={13} color={color.text} />}>{t(`difficulty.${lineup.difficulty}`)}</Fact>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    gap: 4,
    borderWidth: 1,
    borderRadius: radius.tag,
    paddingHorizontal: 7,
    paddingVertical: 2,
    minWidth: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashed: { borderStyle: 'dashed' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: color.raised,
  },
});
