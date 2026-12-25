import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { color } from './tokens';

type Props = { slug: string; size?: number; tint?: string };

/** Each type has its own silhouette, so colour is never the only difference. */
export function GrenadeIcon({ slug, size = 24, tint = color.text }: Props) {
  const line = { stroke: tint, strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      {slug === 'smoke' && (
        <>
          <Path d="M7 18a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 9.2 4.5 4.5 0 0 1 17 18Z" {...line} />
          <Line x1={6} y1={21.5} x2={14} y2={21.5} {...line} />
        </>
      )}
      {slug === 'molotov' && (
        <Path
          d="M12 2.5c.6 3.2 5.8 5.6 5.8 11A5.8 5.8 0 0 1 12 21.5a5.8 5.8 0 0 1-5.8-6c0-2.7 1.5-4.2 2.5-5.9.6 1.3 1.2 1.9 2.1 2.3C11.3 9 10.6 5.6 12 2.5Z"
          {...line}
        />
      )}
      {slug === 'flash' && (
        <>
          <Circle cx={12} cy={12} r={3.6} {...line} />
          <Path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" {...line} />
        </>
      )}
      {slug === 'he' && (
        <>
          <Circle cx={11} cy={14.5} r={6.5} {...line} />
          <Rect x={8.6} y={4} width={4.8} height={4} {...line} />
          <Path d="M13.4 5h3.2l2 4.5" {...line} />
        </>
      )}
      {!['smoke', 'molotov', 'flash', 'he'].includes(slug) && <Circle cx={12} cy={12} r={7} {...line} />}
    </Svg>
  );
}
