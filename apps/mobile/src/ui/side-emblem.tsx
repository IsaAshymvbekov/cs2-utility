import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { color } from './tokens';

type Props = { side: 't' | 'ct' | 'both'; size?: number };

/** Our own team marks: T attack (arrowhead and spark), CT defend (shield and keyhole). */
export function SideEmblem({ side, size = 28 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" style={{ flexShrink: 0 }}>
      {side !== 'ct' && <Attack />}
      {side === 'ct' && <Defend />}
      {side === 'both' && (
        <>
          <Defs>
            <ClipPath id="lower-half">
              <Path d="M32 0V32H0Z" />
            </ClipPath>
          </Defs>
          <G clipPath="url(#lower-half)">
            <Defend />
          </G>
          <Path d="M31 1 1 31" stroke={color.bg} strokeWidth={2.5} />
        </>
      )}
    </Svg>
  );
}

function Attack() {
  return (
    <>
      <Circle cx={16} cy={16} r={15.5} fill={color.t} />
      <Path d="M16 6.5 24.5 23 16 18.6 7.5 23Z" fill="#2A1605" />
      <Path d="M16 21.300l1.3 2.7 2.7 1.2-2.7 1.200L16 29l-1.3-2.6-2.7-1.2 2.7-1.200Z" fill="#2A1605" />
    </>
  );
}

function Defend() {
  return (
    <>
      <Circle cx={16} cy={16} r={15.5} fill={color.ct} />
      <Path d="M16 6l8.5 3v6.500c0 5.2-3.5 8.7-8.5 10.7-5-2-8.5-5.5-8.5-10.700V9Z" fill="#0A1C30" />
      <Circle cx={16} cy={13.8} r={2.6} fill={color.ct} />
      <Rect x={14.9} y={15} width={2.2} height={5.5} rx={0.8} fill={color.ct} />
    </>
  );
}
