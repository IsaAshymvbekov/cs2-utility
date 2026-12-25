import type { Annotation, Screenshot } from '@cs2/domain';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useText } from '@/i18n';
import { color } from '@/ui/tokens';

import { lineupMediaUrl } from '../media';

// Images are 16:9; annotations use the same frame, so they stay in place at any size.
const W = 1600;
const H = 900;

/** A screenshot with its aiming marks drawn on top. */
export function StageImage({ shot }: { shot: Screenshot }) {
  const { l } = useText();
  return (
    <View style={styles.frame}>
      <Image
        source={lineupMediaUrl(shot.storage_path)}
        placeholder={shot.blurhash ? { blurhash: shot.blurhash } : undefined}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={150}
        accessibilityLabel={l(shot.description)}
      />
      {shot.annotations.length > 0 && (
        <Svg style={[StyleSheet.absoluteFill, styles.marks]} viewBox={`0 0 ${W} ${H}`}>
          {shot.annotations.map((a, i) => (
            <Mark key={i} mark={a} />
          ))}
        </Svg>
      )}
    </View>
  );
}

/** Each mark is drawn twice, dark then bright, to stay visible on any background. */
function Mark({ mark }: { mark: Annotation }) {
  const x = mark.x * W;
  const y = mark.y * H;
  const passes = [
    { stroke: '#000000', strokeOpacity: 0.55, width: 16 },
    { stroke: color.mark, strokeOpacity: 1, width: 9 },
  ];
  return passes.map(({ width, ...line }) => {
    const common = { ...line, strokeWidth: width, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
    if (mark.type === 'circle') return <Circle key={width} cx={x} cy={y} r={mark.r * W} {...common} />;
    if (mark.type === 'crosshair') {
      return (
        <Path
          key={width}
          d={`M${x - 42} ${y}h26M${x + 16} ${y}h26M${x} ${y - 42}v26M${x} ${y + 16}v26`}
          {...common}
          strokeWidth={width * 0.7}
        />
      );
    }
    const x2 = mark.x2 * W;
    const y2 = mark.y2 * H;
    const angle = Math.atan2(y2 - y, x2 - x);
    const head = (turn: number) => `${x2 - 60 * Math.cos(angle + turn)} ${y2 - 60 * Math.sin(angle + turn)}`;
    return <Path key={width} d={`M${x} ${y}L${x2} ${y2}M${head(0.5)}L${x2} ${y2}L${head(-0.5)}`} {...common} />;
  });
}

const styles = StyleSheet.create({
  frame: { width: '100%', aspectRatio: 16 / 9, backgroundColor: color.card, overflow: 'hidden' },
  marks: { pointerEvents: 'none' },
});
