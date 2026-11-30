export const DESIGN_TOKENS = {
  brand: {
    name: 'FLIPPER LAB',
    tagline: 'HARDWARE. DECODED.',
    description:
      'An interactive educational hardware simulator for understanding embedded systems, electronic components, communication protocols, and defensive cybersecurity.',
  },
  colors: {
    canvas: '#080A0E',
    surface: '#0E1218',
    surfaceElevated: '#141A22',
    border: '#1E2631',
    accentPhosphor: '#10B981',
    accentPhosphorBright: '#34D399',
    textPrimary: '#F1F5F9',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    semanticNominal: '#10B981',
    semanticProvisional: '#F59E0B',
    semanticAlert: '#EF4444',
  },
  layout: {
    sidebarExpandedWidth: 260,
    sidebarCollapsedWidth: 72,
    topBarHeight: 56,
    contentMaxWidth: 1320,
  },
  motion: {
    durationFastMs: 150,
    easeStandard: [0.16, 1, 0.3, 1] as const,
  },
} as const;
