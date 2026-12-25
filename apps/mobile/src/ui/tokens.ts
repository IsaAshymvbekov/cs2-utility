export const color = {
  bg: '#0E0F11',
  card: '#17191C',
  raised: '#23262B',
  line: '#2C3035',
  keyEdge: '#3C4148',
  text: '#F2F0EC',
  muted: '#A3A6AB',
  accent: '#FF7A1A',
  onAccent: '#160903',
  verified: '#3FCB72',
  t: '#F0A04B',
  ct: '#6FA8E8',
  warning: '#E8C24A',
  danger: '#F0706A',
  mark: '#FF3B30',
  scrim: 'rgba(14, 15, 17, 0.72)',
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const radius = { tag: 6, card: 12 } as const;
/** Minimum touch size on both platforms. */
export const touch = 48;
/** Keeps lines readable on tablets. */
export const maxContentWidth = 720;

export const font = {
  bold: 'GolosText_700Bold',
  strong: 'GolosText_600SemiBold',
  body: 'GolosText_400Regular',
} as const;
