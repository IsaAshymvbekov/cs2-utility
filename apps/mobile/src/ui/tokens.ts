export const color = {
  bg: '#0E0F11',
  card: '#17191C',
  raised: '#202327',
  line: '#2C3035',
  text: '#F2F0EC',
  muted: '#A3A6AB',
  accent: '#FF5A1F',
  onAccent: '#160903',
  t: '#D9B36C',
  ct: '#7FA6C9',
  warning: '#E8B44A',
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const radius = { tag: 2, card: 6 } as const;
/** Minimum touch size on both platforms. */
export const touch = 48;
/** Keeps lines readable on tablets. */
export const maxContentWidth = 720;

export const font = {
  display: 'SofiaSansCondensed_800ExtraBold',
  heading: 'SofiaSansCondensed_700Bold',
  body: 'GolosText_400Regular',
  strong: 'GolosText_600SemiBold',
} as const;
