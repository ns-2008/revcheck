/**
 * RevCheck design tokens — premium automotive.
 *
 * One identity everywhere: black, charcoal, white, muted grey.
 * No blue, navy, green or cyan. Red is reserved for genuine automotive
 * warnings (critical faults, tail-light accents in photography).
 *
 * The `navy*` / `steel` names are kept so existing screens compile, but they
 * now resolve to charcoal and grey.
 */

export const palette = {
  // Backgrounds
  black: '#000000',
  bg: '#000000', // app background
  bgRaised: '#0B0B0B',
  surface: '#141414', // charcoal panels
  surfaceHigh: '#1E1E1E',
  navy: '#050505', // dashboard background (black)
  navySurface: '#141414', // deep charcoal panels
  navyHigh: '#1E1E1E', // lighter charcoal for depth

  // Lines
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.22)',

  // Neutral / metallic accent
  accent: '#E6E8EB', // silver-white, primary interactive colour
  accentSoft: 'rgba(230, 232, 235, 0.08)',
  steel: '#B5B5B5', // muted grey for links, icons, secondary accents
  steelSoft: 'rgba(255, 255, 255, 0.08)',

  // Meaning colours: neutral except red. Warnings read through label + icon.
  green: '#E6E6E6',
  greenSoft: 'rgba(255, 255, 255, 0.08)',
  amber: '#D4D4D4',
  amberSoft: 'rgba(255, 255, 255, 0.12)',
  red: '#E0483E',
  redSoft: 'rgba(224, 72, 62, 0.14)',

  // Text
  text: '#F5F5F5',
  textSecondary: 'rgba(245, 245, 245, 0.64)',
  textMuted: 'rgba(245, 245, 245, 0.40)',
  textOnLight: '#0A0B0D',

  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.55)',
} as const;

/** Gradients are only used as photo scrims for text legibility. */
export const gradients = {
  photoTop: ['rgba(0,0,0,1)', 'rgba(0,0,0,0)'] as const,
  photoBottom: ['rgba(0,0,0,0)', 'rgba(0,0,0,1)'] as const,
  photoBottomNavy: ['rgba(30,30,30,0)', 'rgba(30,30,30,1)'] as const,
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
  overline: { fontSize: 11, lineHeight: 14, fontWeight: '600', letterSpacing: 2.4, textTransform: 'uppercase' },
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
