import type { LineupDetail, ThrowVariant } from '@cs2/domain';
import { StyleSheet, View } from 'react-native';

import { useText } from '@/i18n';
import { Txt } from '@/ui/text';
import { color, radius, space } from '@/ui/tokens';

import { VerificationTag } from './lineup-tags';

type Callout = LineupDetail['landing'];

/** Keeps three things apart: where it lands, what it covers, whom it blocks. */
export function CalloutsPanel({ lineup }: { lineup: LineupDetail }) {
  const { t } = useText();
  const byRole = (role: 'primary' | 'secondary' | 'blocks') =>
    lineup.coverage.filter((c) => c.role === role).map((c) => c.callout);
  const groups: { key: string; items: Callout[] }[] = [
    { key: 'start', items: [lineup.start] },
    { key: 'landing', items: [lineup.landing] },
    { key: 'target', items: [lineup.target] },
    { key: 'primary', items: byRole('primary') },
    { key: 'secondary', items: byRole('secondary') },
    { key: 'blocks', items: byRole('blocks') },
  ];
  return (
    <View style={styles.card}>
      {groups
        .filter((g) => g.items.length > 0)
        .map((g) => (
          <View key={g.key} style={styles.entry}>
            <Txt variant="small" tone="muted">{t(`callouts.${g.key}`)}</Txt>
            {g.items.map((c) => (
              <CalloutText key={c.id} callout={c} />
            ))}
          </View>
        ))}
    </View>
  );
}

function CalloutText({ callout }: { callout: Callout }) {
  const { t, l } = useText();
  return (
    <View>
      <Txt variant="strong">{l(callout.name)}</Txt>
      {callout.alt_names.length > 0 && (
        <Txt variant="small" tone="muted">{t('callouts.also', { names: callout.alt_names.join(', ') })}</Txt>
      )}
      {callout.description && <Txt variant="small" tone="muted">{l(callout.description)}</Txt>}
    </View>
  );
}

export function InfoPanel({ lineup, variant }: { lineup: LineupDetail; variant: ThrowVariant }) {
  const { t, l, language } = useText();
  const date = (iso: string) => new Date(iso).toLocaleDateString(language);
  const yesNo = (value: boolean) => (value ? t('info.yes') : t('info.no'));
  const rows: [string, string][] = [
    [t('info.movement'), variant.direction ? `${t(`movement.${variant.movement}`)}, ${t(`direction.${variant.direction}`)}` : t('movement.none')],
    [t('info.jump'), yesNo(variant.requires_jump)],
    [t('info.crouch'), yesNo(variant.requires_crouch)],
    ...(variant.release_timing ? [[t('keys.timing'), l(variant.release_timing)] as [string, string]] : []),
    ...(lineup.verified_game_build ? [[t('info.build'), lineup.verified_game_build] as [string, string]] : []),
    ...(lineup.verified_at ? [[t('info.verifiedAt'), date(lineup.verified_at)] as [string, string]] : []),
    ...(lineup.author ? [[t('info.author'), lineup.author.username] as [string, string]] : []),
  ];
  return (
    <View style={styles.card}>
      {rows.map(([label, value]) => (
        <View key={label} style={styles.row}>
          <Txt tone="muted" style={styles.label}>{label}</Txt>
          <Txt variant="strong" style={styles.value}>{value}</Txt>
        </View>
      ))}
      {lineup.history.length > 0 && (
        <View style={styles.entry}>
          <Txt variant="strong">{t('info.history')}</Txt>
          {lineup.history.map((h) => (
            <View key={h.id} style={styles.historyRow}>
              <VerificationTag value={h.status} />
              <Txt variant="small" tone="muted" style={styles.value}>
                {[date(h.created_at), h.game_build, h.notes].filter(Boolean).join(', ')}
              </Txt>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.l, padding: space.l, borderRadius: radius.card, backgroundColor: color.card },
  entry: { gap: space.xs },
  row: { flexDirection: 'row', gap: space.m },
  label: { flex: 1 },
  value: { flex: 1 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
});
