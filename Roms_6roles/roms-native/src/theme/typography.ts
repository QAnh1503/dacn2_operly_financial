import type { TextStyle } from 'react-native';

/**
 * ROMS Native - Typography Tokens
 *
 * Body: system sans-serif.
 * Heading: serif style inspired by ROMS Web.
 */

export const fontSize = {
  '2xs': 9,
  xs: 10,
  sm: 12,
  md: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 32,
  '5xl': 36,
} as const;

export const lineHeight = {
  tight: 1.2,
  normal: 1.5,
  relaxed: 1.65,
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
} as const;

/**
 * Reusable text styles.
 */
export const typography = {
  // Display
  display: {
    fontSize: fontSize['5xl'],
    lineHeight: 42,
    fontWeight: fontWeight.bold,
  },

  // Headings
  h1: {
    fontSize: fontSize['4xl'],
    lineHeight: 38,
    fontWeight: fontWeight.semibold,
    fontFamily: 'serif',
  },

  h2: {
    fontSize: fontSize['3xl'],
    lineHeight: 34,
    fontWeight: fontWeight.semibold,
    fontFamily: 'serif',
  },

  h3: {
    fontSize: fontSize['2xl'],
    lineHeight: 30,
    fontWeight: fontWeight.semibold,
  },

  h4: {
    fontSize: fontSize.xl,
    lineHeight: 28,
    fontWeight: fontWeight.semibold,
  },

  h5: {
    fontSize: fontSize.lg,
    lineHeight: 26,
    fontWeight: fontWeight.semibold,
  },

  // Body
  bodyLarge: {
    fontSize: fontSize.md,
    lineHeight: 22,
    fontWeight: fontWeight.regular,
  },

  body: {
    fontSize: fontSize.base,
    lineHeight: 24,
    fontWeight: fontWeight.regular,
  },

  bodySmall: {
    fontSize: fontSize.sm,
    lineHeight: 18,
    fontWeight: fontWeight.regular,
  },

  // Labels
  label: {
    fontSize: fontSize.sm,
    lineHeight: 18,
    fontWeight: fontWeight.medium,
  },

  labelSmall: {
    fontSize: fontSize.xs,
    lineHeight: 15,
    fontWeight: fontWeight.medium,
  },

  // Supporting text
  caption: {
    fontSize: fontSize.xs,
    lineHeight: 15,
    fontWeight: fontWeight.regular,
  },

  overline: {
    fontSize: fontSize['2xs'],
    lineHeight: 14,
    fontWeight: fontWeight.bold,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },

  // Buttons
  button: {
    fontSize: fontSize.md,
    lineHeight: 20,
    fontWeight: fontWeight.semibold,
  },

  buttonSmall: {
    fontSize: fontSize.sm,
    lineHeight: 18,
    fontWeight: fontWeight.semibold,
  },

  // Numeric / KPI
  kpi: {
    fontSize: fontSize['3xl'],
    lineHeight: 34,
    fontWeight: fontWeight.bold,
  },

  price: {
    fontSize: fontSize.xl,
    lineHeight: 28,
    fontWeight: fontWeight.bold,
  },
} satisfies Record<string, TextStyle>;

export type TypographyToken = keyof typeof typography;