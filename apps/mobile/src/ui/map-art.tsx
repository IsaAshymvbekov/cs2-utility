import type { ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { color } from './tokens';

type Art = { ground: string; ink: string; glow: string; picture: ReactNode };

const line = { fill: 'none', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** One small scene per map, drawn for this app on a 100 x 100 field. */
const scenes: Record<string, Art> = {
  mirage: {
    ground: '#6B4A22', ink: '#F1C27A', glow: '#C98A3A',
    picture: (
      <>
        <Circle cx={68} cy={30} r={13} fill="#FFD98F" />
        <Path d="M18 82V52a15 15 0 0 1 30 0v30M56 82V60a10 10 0 0 1 20 0v22" stroke="#F1C27A" {...line} />
        <Path d="M10 82h80" stroke="#F1C27A" {...line} />
        <Path d="M33 37V26M33 26l-4 4M33 26l4 4" stroke="#F1C27A" {...line} />
      </>
    ),
  },
  dust2: {
    ground: '#6A5327', ink: '#EFD18B', glow: '#B8913F',
    picture: (
      <>
        <Circle cx={30} cy={28} r={11} fill="#FFE3A1" />
        <Path d="M8 72c14-22 26-22 40-6s26 12 44-10" stroke="#EFD18B" {...line} />
        <Path d="M8 86c18-10 32-8 46-3s26 3 38-3" stroke="#EFD18B" {...line} />
        <Path d="M66 54V36h16v14" stroke="#EFD18B" {...line} />
      </>
    ),
  },
  inferno: {
    ground: '#6E3220', ink: '#F3A982', glow: '#C2532C',
    picture: (
      <>
        <Path d="M36 84V44l14-16 14 16v40M50 28V16M45 20h10" stroke="#F3A982" {...line} />
        <Path d="M44 84V70a6 6 0 0 1 12 0v14M18 84V60h18M64 60h18v24M12 84h76" stroke="#F3A982" {...line} />
        <Circle cx={50} cy={50} r={5} stroke="#F3A982" {...line} />
      </>
    ),
  },
  nuke: {
    ground: '#1F4E57', ink: '#8FDBE3', glow: '#2F8793',
    picture: (
      <>
        <Path d="M18 84c6-14 7-28 3-42h28c-4 14-3 28 3 42ZM60 84V56h26v28M10 84h80" stroke="#8FDBE3" {...line} />
        <Path d="M27 32c-3-6 4-9 8-6 1-7 12-6 12 1 5 0 6 7 1 8" stroke="#8FDBE3" {...line} />
        <Path d="M68 66h10M68 74h10" stroke="#8FDBE3" {...line} />
      </>
    ),
  },
  ancient: {
    ground: '#24513A', ink: '#93D6A5', glow: '#3B8558',
    picture: (
      <>
        <Path d="M12 84h76M20 84V70h60v14M28 70V57h44v13M37 57V45h26v12M44 45V34h12v11" stroke="#93D6A5" {...line} />
        <Path d="M46 84V74h8v10M16 40c8-2 12-8 11-16-8 1-12 7-11 16ZM16 40v12" stroke="#93D6A5" {...line} />
      </>
    ),
  },
  anubis: {
    ground: '#5F4A1C', ink: '#F0D27C', glow: '#A9852F',
    picture: (
      <>
        <Path d="M50 50V86M32 58h36M50 50c-14-12-12-32 0-32s14 20 0 32Z" stroke="#F0D27C" {...line} />
        <Path d="M10 86h26M64 86h26M14 78h12M74 78h12" stroke="#F0D27C" {...line} />
      </>
    ),
  },
  cache: {
    ground: '#4A5423', ink: '#D3DF86', glow: '#7C8C35',
    picture: (
      <>
        <Path d="M14 84V58h34v26ZM52 84V58h34v26ZM33 58V32h34v26Z" stroke="#D3DF86" {...line} />
        <Path d="M22 66v10M31 66v10M40 66v10M60 66v10M69 66v10M78 66v10M42 40v10M50 40v10M58 40v10" stroke="#D3DF86" {...line} />
      </>
    ),
  },
  overpass: {
    ground: '#2F4A60', ink: '#A5CBE8', glow: '#4C7899',
    picture: (
      <>
        <Path d="M8 44h84M8 54h84M20 54v30M80 54v30M20 84c0-34 60-34 60 0" stroke="#A5CBE8" {...line} />
        <Path d="M26 34h20l4 8H22ZM60 88c8-5 14 4 24-1M12 90c6-4 12 2 18-1" stroke="#A5CBE8" {...line} />
      </>
    ),
  },
  train: {
    ground: '#4B3A5C', ink: '#CDB4E6', glow: '#775B94',
    picture: (
      <>
        <Path d="M28 74V32a10 10 0 0 1 10-10h24a10 10 0 0 1 10 10v42ZM28 52h44M50 28v24" stroke="#CDB4E6" {...line} />
        <Circle cx={39} cy={63} r={4} fill="#CDB4E6" />
        <Circle cx={61} cy={63} r={4} fill="#CDB4E6" />
        <Path d="M36 74 26 88M64 74l10 14M32 82h36" stroke="#CDB4E6" {...line} />
      </>
    ),
  },
  vertigo: {
    ground: '#27416E', ink: '#A3C2F5', glow: '#4268AB',
    picture: (
      <>
        <Path d="M26 86V38h22v48M34 48h6M34 58h6M34 68h6M54 86V22M48 30h40M54 22l26 8M54 22l-6 8M80 30v14M75 44h10v8H75Z" stroke="#A3C2F5" {...line} />
        <Path d="M12 86h76" stroke="#A3C2F5" {...line} />
      </>
    ),
  },
};

const fallback: Art = {
  ground: color.raised, ink: color.muted, glow: color.keyEdge,
  picture: <Path d="M20 30l20-8 20 8 20-8v50l-20 8-20-8-20 8ZM40 22v50M60 30v50" stroke={color.muted} {...line} />,
};

/** Wide picture behind a map's name. The drawing sits in the upper right, clear of the text. */
export function MapScene({ slug }: { slug: string }) {
  const art = scenes[slug] ?? fallback;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 200 100" preserveAspectRatio="xMaxYMid slice">
      <Rect width={200} height={100} fill={art.ground} />
      <Circle cx={164} cy={40} r={56} fill={art.glow} fillOpacity={0.35} />
      <Circle cx={164} cy={40} r={38} fill={art.glow} fillOpacity={0.45} />
      <G transform="translate(130 6) scale(0.68)">{art.picture}</G>
    </Svg>
  );
}

/** Round badge for lists and headings. */
export function MapBadge({ slug, size = 40 }: { slug: string; size?: number }) {
  const art = scenes[slug] ?? fallback;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" style={{ flexShrink: 0 }}>
      <Circle cx={50} cy={50} r={49} fill={art.ground} />
      <G transform="translate(17 13) scale(0.66)">{art.picture}</G>
      <Circle cx={50} cy={50} r={47} fill="none" stroke={art.ink} strokeWidth={4} />
    </Svg>
  );
}
