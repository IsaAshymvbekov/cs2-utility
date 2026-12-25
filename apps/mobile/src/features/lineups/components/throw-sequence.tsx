import { isMouse, keyLabel, keyState, toBeats, type KeyState, type ThrowAction, type ThrowVariant } from '@cs2/domain';
import { Ionicons } from '@expo/vector-icons';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useText } from '@/i18n';
import { useDevice } from '@/lib/device-store';
import { Button } from '@/ui/controls';
import { KeyCap } from '@/ui/key-cap';
import { Txt } from '@/ui/text';
import { color, radius, space } from '@/ui/tokens';

/** Speed of the demonstration. It shows the order, not the real timing. */
const BEAT_MS = 1000;

type Props = { variant: ThrowVariant; large?: boolean };

/** Keys pressed together share a frame and a plus; an arrow means "then". */
export function ThrowSequence({ variant, large }: Props) {
  const { t, l } = useText();
  const bindings = useDevice((s) => s.keyBindings);
  const beats = useMemo(() => toBeats(variant.actions), [variant.actions]);
  const [current, setCurrent] = useState<number | null>(null);
  const [tapped, setTapped] = useState<ThrowAction | null>(null);

  useEffect(() => {
    if (current === null) return;
    const timer = setTimeout(() => setCurrent(current + 1 < beats.length ? current + 1 : null), BEAT_MS);
    return () => clearTimeout(timer);
  }, [current, beats.length]);

  useEffect(() => {
    if (!tapped) return;
    const timer = setTimeout(() => setTapped(null), 900);
    return () => clearTimeout(timer);
  }, [tapped]);

  const nameOf = (a: ThrowAction) => (isMouse(a.input) ? t(`keys.${a.input}`) : keyLabel(a.input, bindings));
  const say = (a: ThrowAction) => t(`keys.say.${a.action}`, { key: nameOf(a) });
  const beatText = (actions: ThrowAction[]) => actions.map(say).join(` ${t('keys.and')} `);

  function stateOf(action: ThrowAction, beatIndex: number): KeyState {
    if (tapped?.id === action.id) return action.action === 'release' ? 'released' : 'down';
    return keyState(beats, beatIndex, action, current);
  }

  const playing = current === null ? undefined : beats[current];
  const measured = variant.actions.some((a) => a.delay_ms !== null);

  return (
    <View style={styles.box}>
      <View style={styles.row}>
        {beats.map((beat, i) => (
          <Fragment key={beat.beat}>
            {i > 0 && <Ionicons name="arrow-forward" size={18} color={color.muted} style={styles.arrow} />}
            <View style={[styles.beat, beat.actions.length > 1 && styles.together]}>
              {beat.actions.map((a, j) => (
                <Fragment key={a.id}>
                  {j > 0 && <Txt variant="heading" tone="muted" style={styles.plus}>+</Txt>}
                  <KeyCap
                    face={isMouse(a.input) ? { mouse: a.input === 'primary_attack' ? 'left' : 'right' } : { key: keyLabel(a.input, bindings) }}
                    caption={t(`keys.${a.action}`)}
                    label={say(a)}
                    state={stateOf(a, i)}
                    large={large}
                    onPress={() => {
                      setCurrent(null);
                      setTapped(a);
                    }}
                  />
                </Fragment>
              ))}
            </View>
          </Fragment>
        ))}
      </View>

      <View accessibilityLiveRegion="polite" style={styles.caption}>
        <Txt variant="strong">
          {tapped ? say(tapped) : playing ? `${(current ?? 0) + 1}. ${beatText(playing.actions)}` : t('keys.hint')}
        </Txt>
      </View>

      <Button
        kind="secondary"
        label={current === null ? t('keys.play') : t('keys.stop')}
        icon={<Ionicons name={current === null ? 'play' : 'stop'} size={16} color={color.text} />}
        onPress={() => {
          setTapped(null);
          setCurrent(current === null ? 0 : null);
        }}
      />

      {variant.release_timing && (
        <Txt variant="small" tone="muted">{`${t('keys.timing')}: ${l(variant.release_timing)}`}</Txt>
      )}
      {!measured && <Txt variant="small" tone="muted">{t('keys.orderOnly')}</Txt>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.m },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: space.s },
  beat: { flexDirection: 'row', alignItems: 'center', gap: space.s, paddingVertical: space.s },
  together: { borderWidth: 1, borderStyle: 'dashed', borderColor: color.keyEdge, borderRadius: radius.card, paddingHorizontal: space.s },
  arrow: { marginBottom: 20 },
  plus: { marginBottom: 20 },
  caption: { minHeight: 42, alignItems: 'center', justifyContent: 'center' },
});
