import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { color } from './tokens';

type Props = { slug: string; size?: number };

const discs: Record<string, string> = { smoke: '#59636E', molotov: '#A8442C', flash: '#A88A2C', he: '#55693F' };

/** Small colour pictures for choosing a grenade type. Drawn for this app. */
export function GrenadeArt({ slug, size = 44 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" style={{ flexShrink: 0 }}>
      <Circle cx={24} cy={24} r={23} fill={discs[slug] ?? color.raised} />
      <Circle cx={24} cy={24} r={22} fill="none" stroke="#FFFFFF" strokeOpacity={0.18} strokeWidth={2} />
      {slug === 'smoke' && (
        <G transform="rotate(14 24 24)">
          <Rect x={17} y={16} width={14} height={23} rx={3} fill="#C9D1D8" />
          <Rect x={17} y={16} width={5} height={23} rx={2.5} fill="#E9EEF2" />
          <Rect x={17} y={23} width={14} height={4} fill="#4A90C4" />
          <Rect x={20} y={10} width={8} height={6} rx={1.5} fill="#8A949D" />
          <Path d="M27 11h5l3 11" stroke="#DDE3E8" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={17} cy={11.5} r={3} stroke="#DDE3E8" strokeWidth={1.6} fill="none" />
        </G>
      )}
      {slug === 'molotov' && (
        <G transform="rotate(12 24 24)">
          <Path d="M21 18h6v4c3 1.5 4.5 3.5 4.5 7v8a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-8c0-3.5 1.5-5.5 4.5-7Z" fill="#7FA66A" />
          <Path d="M16.5 30h15v7a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3Z" fill="#E0A63C" />
          <Path d="M19 27c.3-1.5 1-2.5 2.2-3.200V38H19Z" fill="#FFFFFF" fillOpacity={0.35} />
          <Rect x={20.5} y={15} width={7} height={4} rx={1} fill="#E9E1D0" />
          <Path d="M24 4c.6 3 4.5 4.6 4.5 8.200A4.4 4.4 0 0 1 24 16.500a4.4 4.4 0 0 1-4.5-4.300c0-2 1-3 2-4.200C22.7 7 23.7 6 24 4Z" fill="#FFB02E" />
          <Path d="M24 9.500c.3 1.5 2 2.2 2 4a2 2 0 0 1-4 0c0-1.5 1.5-2.3 2-4Z" fill="#FFF0B3" />
        </G>
      )}
      {slug === 'flash' && (
        <G transform="rotate(14 24 24)">
          <Rect x={18.5} y={15} width={11} height={25} rx={2.5} fill="#D8DCE0" />
          <Path d="M18.5 20h11M18.5 25h11M18.5 30h11M18.5 35h11" stroke="#7C858D" strokeWidth={1.8} />
          <Circle cx={24} cy={22.5} r={1.3} fill="#4B535A" />
          <Circle cx={24} cy={27.5} r={1.3} fill="#4B535A" />
          <Circle cx={24} cy={32.5} r={1.3} fill="#4B535A" />
          <Rect x={20.5} y={9} width={7} height={6} rx={1.5} fill="#8A949D" />
          <Path d="M26 10h5l2.5 10" stroke="#F0F2F4" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      )}
      {slug === 'he' && (
        <G transform="rotate(10 24 24)">
          <Circle cx={23} cy={28} r={11} fill="#7F9A58" />
          <Path d="M15 24a11 11 0 0 1 7-6.5" stroke="#C5D6A4" strokeWidth={2.4} fill="none" strokeLinecap="round" />
          <Path d="M12.5 28h21" stroke="#526637" strokeWidth={2} />
          <Rect x={19} y={12} width={8} height={6} rx={1.5} fill="#A8B08F" />
          <Path d="M26 13h5.500l3.5 9" stroke="#D9DEC8" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={16} cy={13.5} r={3} stroke="#D9DEC8" strokeWidth={1.6} fill="none" />
        </G>
      )}
    </Svg>
  );
}
