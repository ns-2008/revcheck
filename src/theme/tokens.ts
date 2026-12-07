/**
 * RevCheck design tokens — premium automotive.
 *
 * Home follows a luxury-car website look (pure black, white type, photography).
 * Diagnose follows a diagnostic-dashboard look (deep navy, metallic neutrals).
 * Colour is reserved for meaning: amber = warning, red = critical, green = verified OK.
 */

export const palette = {
  // Backgrounds
  black: '#000000',
  bg: '#08090B', // app background (near-black)
  bgRaised: '#0F1114',
  surface: '#14171B', // charcoal panels
  surfaceHigh: '#1C2026',
  navy: '#0E1622', // diagnose dashboard background
  navySurface: '#162131',
  navyHigh: '#1F2C3F',

  // Lines
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.22)',

  // Neutral / metallic accent
  accent: '#E6E8EB', // silver-white, primary interactive colour
  accentSoft: 'rgba(230, 232, 235, 0.08)',
  steel: '#8DA2BF', // cool metallic for icons and links on navy
  steelSoft: 'rgba(141, 162, 191, 0.14)',

  // Meaning colours
  green: '#6FBF8E',
  greenSoft: 'rgba(111, 191, 142, 0.14)',
  amber: '#E3A93B',
  amberSoft: 'rgba(227, 169, 59, 0.14)',
  red: '#E0483E',
  redSoft: 'rgba(224, 72, 62, 0.14)',

  // Text
  text: '#F3F4F6',
  textSecondary: 'rgba(243, 244, 246, 0.64)',
  textMuted: 'rgba(243, 244, 246, 0.40)',
  textOnLight: '#0A0B0D',

  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.55)',
} as const;

/** Gradients are only used as photo scrims for text legibility. */
export const gradients = {
  photoTop: ['rgba(0,0,0,1)', 'rgba(0,0,0,0)'] as const,
  photoBottom: ['rgba(0,0,0,0)', 'rgba(0,0,0,1)'] as const,
  photoBottomNavy: ['rgba(14,22,34,0)', 'rgba(14,22,34,1)'] as const,
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/** Restrained corners: near-square, like automotive brand UI. */
export const radius = {
  sm: 2,
  md: 4,
  lg: 8,
  xl: 12,
  pill: 999,
} as const;

export const type = {
  display: { fontSize: 38, lineHeight: 42, fontWeight: '800', letterSpacing: 1.5 },
  h1: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.3 },
  h2: { fontSize: 19, lineHeight: 25, fontWeight: '600', letterSpacing: -0.1 },
  h3: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 14, lineHeight: 21, fontWeight: '400' },
  bodyStrong: { fontSize: 14, lineHeight: 21, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
  overline: { fontSize: 11, lineHeight: 14, fontWeight: '600', letterSpacing: 2.4 },
  button: { fontSize: 13, lineHeight: 16, fontWeight: '700', letterSpacing: 1.6 },
  metric: { fontSize: 24, lineHeight: 28, fontWeight: '600', letterSpacing: -0.3 },
  metricLarge: { fontSize: 34, lineHeight: 38, fontWeight: '600', letterSpacing: -0.6 },
} as const;

export type Severity = 'ok' | 'info' | 'caution' | 'critical' | 'unknown';

/** 'unknown' is used whenever there is no real data. */
export const severityColors: Record<Severity, { fg: string; bg: string; label: string }> = {
  ok: { fg: palette.green, bg: palette.greenSoft, label: 'No issues' },
  info: { fg: palette.steel, bg: palette.steelSoft, label: 'Info' },
  caution: { fg: palette.amber, bg: palette.amberSoft, label: 'Warning' },
  critical: { fg: palette.red, bg: palette.redSoft, label: 'Critical' },
  unknown: { fg: palette.textMuted, bg: palette.accentSoft, label: 'No data' },
};

export const motion = {
  fast: 160,
  base: 240,
  slow: 380,
  stagger: 50,
} as const;
