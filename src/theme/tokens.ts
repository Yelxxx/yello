/**
 * Yello! Design Tokens
 * Minimalist, warm, neat, and genuine — centered on soft sunshine yellows,
 * warm cream paper, muted honey accents, and crisp ink typography.
 */

export const Colors = {
  // Surfaces
  background: '#FFFDF7',       // Warm ivory paper
  surface: '#FFFFFF',          // Clean card white
  surfaceTinted: '#FFF9E6',    // Soft buttercream tint
  surfaceWarm: '#FEF3C7',      // Gentle sunlit note surface

  // Brand yellows & honey
  primary: '#F4C430',          // Warm sunflower yellow
  primaryDeep: '#D99B00',      // Honey gold (high-contrast buttons/accents)
  primarySoft: '#FDE68A',      // Soft pastel yellow
  primaryMuted: '#FEF9C3',     // Subtle highlight pill

  // Bee & botanical accents
  ink: '#26211A',              // Deep warm espresso (softer than pure black)
  inkSecondary: '#665C4E',     // Muted warm taupe
  inkMuted: '#9B907E',         // Subtle metadata text
  sage: '#7A9A65',             // Minimalist sunflower leaf green
  sageSoft: '#EAF2E3',         // Soft leaf tint
  terracotta: '#D96B43',       // Warm terracotta for recording / destructive states
  terracottaSoft: '#FDECE6',

  // Borders & hairlines
  border: '#EFE7D4',
  borderStrong: '#E2D5B8',
  shadow: '#3B2F18',

  // Sticky note paper options
  notePapers: [
    { id: 'butter', name: 'Butter', bg: '#FFF7CC', border: '#F2DE8A' },
    { id: 'cream', name: 'Cream', bg: '#FFFDF7', border: '#EAE0C8' },
    { id: 'honey', name: 'Honey', bg: '#FFEAA7', border: '#EED078' },
    { id: 'petal', name: 'Petal', bg: '#FDF0ED', border: '#F2D2CA' },
    { id: 'sage', name: 'Meadow', bg: '#EEF5E8', border: '#D1E2C4' },
  ],

  // Doodle brush ink swatches
  inkPalette: [
    { id: 'espresso', name: 'Ink', hex: '#26211A' },
    { id: 'honey', name: 'Honey', hex: '#D99B00' },
    { id: 'sunflower', name: 'Sunflower', hex: '#F4C430' },
    { id: 'terracotta', name: 'Clay', hex: '#D96B43' },
    { id: 'sage', name: 'Leaf', hex: '#5D7F49' },
    { id: 'sky', name: 'Dusk', hex: '#547AA5' },
  ],
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const Typography = {
  heroTitle: {
    fontSize: 30,
    fontWeight: '700' as const,
    letterSpacing: -0.6,
    color: Colors.ink,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
    color: Colors.ink,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
    color: Colors.ink,
  },
  body: {
    fontSize: 15,
    fontWeight: '400' as const,
    lineHeight: 22,
    color: Colors.ink,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
    letterSpacing: 0.2,
    color: Colors.inkSecondary,
  },
  label: {
    fontSize: 11,
    fontWeight: '600' as const,
    letterSpacing: 0.9,
    textTransform: 'uppercase' as const,
    color: Colors.inkMuted,
  },
} as const;

export const Shadows = {
  soft: {
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  card: {
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
} as const;
