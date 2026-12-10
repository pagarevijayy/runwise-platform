// Exact design tokens from docs/design-tokens.md and SPEC.md

export const colors = {
  background: '#FAF8F5',
  surface: '#FFFFFF',
  textPrimary: '#17221D',
  textMuted: '#66706B',
  accent: '#D9FB41',
  success: '#2E7D5B',
  warning: '#C77700',
  danger: '#B23A3A',
  border: '#E8E4DC',
} as const

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const

export const radius = {
  small: 10,
  medium: 16,
  large: 24,
} as const

export const typography = {
  h1: { fontSize: 32, lineHeight: 37, fontWeight: '700' as const },
  h2: { fontSize: 24, lineHeight: 29, fontWeight: '600' as const },
  body: { fontSize: 16, lineHeight: 25, fontWeight: '400' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
} as const
