/**
 * Hand-designed SVG symbol paths for section decorations.
 * Each section has its own unique symbol vocabulary.
 * Paths are designed for a 12x12 viewBox unless noted.
 */

export type SymbolType =
  // Hero
  | 'staffArc'
  | 'sparkle4'
  | 'sparkle6'
  | 'flourish'
  // About
  | 'noteHead'
  | 'quaverTick'
  | 'brushTip'
  | 'pencilHatch'
  | 'paletteSwatch'
  | 'paperclip'
  // Lore
  | 'asteriskStar'
  | 'marginBracket'
  | 'underlineStroke'
  | 'inkBlot'
  // Schedule
  | 'checkbox'
  | 'bulletDot'
  | 'clockTick'
  | 'highlighterSwipe'
  // Gallery
  | 'cropCorner'
  | 'photoTriangle'
  | 'polaroidHint'
  | 'splatterCluster'
  // Links
  | 'labelTag'
  | 'stampEdge'
  | 'arrowDoodle'
  | 'tapeEdge';

export interface SymbolDef {
  path: string;
  viewBox?: string;
  strokeOnly?: boolean;
  defaultScale?: number;
}

export const symbols: Record<SymbolType, SymbolDef> = {
  // ========== HERO SYMBOLS ==========
  staffArc: {
    path: 'M1 3 Q6 1 11 3 M1 5 Q6 3 11 5 M1 7 Q6 5 11 7 M1 9 Q6 7 11 9',
    strokeOnly: true,
    defaultScale: 2.5,
  },
  sparkle4: {
    path: 'M6 1 L6 11 M1 6 L11 6',
    strokeOnly: true,
    defaultScale: 0.8,
  },
  sparkle6: {
    path: 'M6 0.5 L6 11.5 M1 6 L11 6 M2.5 2.5 L9.5 9.5 M9.5 2.5 L2.5 9.5',
    strokeOnly: true,
    defaultScale: 0.9,
  },
  flourish: {
    path: 'M1 8 Q3 2 6 6 Q9 10 11 4',
    strokeOnly: true,
    defaultScale: 1.5,
  },

  // ========== ABOUT SYMBOLS ==========
  noteHead: {
    path: 'M4 7 C4 5 6 4 8 5 C10 6 10 8 8 9 C6 10 4 9 4 7 M10 5 L10 1',
    strokeOnly: true,
    defaultScale: 1,
  },
  quaverTick: {
    path: 'M3 8 C3 6 5 5 7 6 C9 7 9 9 7 10 C5 11 3 10 3 8 M9 6 L9 1 Q11 2 10 4',
    strokeOnly: true,
    defaultScale: 1,
  },
  brushTip: {
    path: 'M2 10 Q4 8 5 4 Q6 2 8 1 Q7 3 7 5 Q8 7 10 9',
    strokeOnly: true,
    defaultScale: 1.2,
  },
  pencilHatch: {
    path: 'M1 1 L4 4 M3 1 L6 4 M5 1 L8 4 M1 3 L4 6 M1 5 L4 8',
    strokeOnly: true,
    defaultScale: 1,
  },
  paletteSwatch: {
    path: 'M2 3 L10 3 L10 9 L2 9 Z',
    strokeOnly: false,
    defaultScale: 1.2,
  },
  paperclip: {
    path: 'M4 2 L4 9 Q4 11 6 11 Q8 11 8 9 L8 4 Q8 3 7 3 Q6 3 6 4 L6 8',
    strokeOnly: true,
    defaultScale: 1.3,
  },

  // ========== LORE SYMBOLS ==========
  asteriskStar: {
    path: 'M6 1 L6 11 M1.5 3.5 L10.5 8.5 M10.5 3.5 L1.5 8.5',
    strokeOnly: true,
    defaultScale: 0.7,
  },
  marginBracket: {
    path: 'M4 1 L2 1 L2 11 L4 11',
    strokeOnly: true,
    defaultScale: 1.2,
  },
  underlineStroke: {
    path: 'M1 6 Q4 4 6 6 Q8 8 11 6',
    strokeOnly: true,
    defaultScale: 1.5,
  },
  inkBlot: {
    path: 'M6 4 Q4 3 3 5 Q2 7 4 8 Q5 9 6 8 Q7 9 8 8 Q10 7 9 5 Q8 3 6 4 Z',
    strokeOnly: false,
    defaultScale: 1,
  },

  // ========== SCHEDULE SYMBOLS ==========
  checkbox: {
    path: 'M2 2 L10 2 L10 10 L2 10 Z',
    strokeOnly: true,
    defaultScale: 0.8,
  },
  bulletDot: {
    path: 'M6 6 m-2.5 0 a2.5 2.5 0 1 0 5 0 a2.5 2.5 0 1 0 -5 0',
    strokeOnly: false,
    defaultScale: 0.6,
  },
  clockTick: {
    path: 'M6 1 L6 3 M6 9 L6 11 M1 6 L3 6 M9 6 L11 6',
    strokeOnly: true,
    defaultScale: 1,
  },
  highlighterSwipe: {
    path: 'M1 5 L11 5 L11 8 L1 8 Z',
    strokeOnly: false,
    defaultScale: 2,
  },

  // ========== GALLERY SYMBOLS ==========
  cropCorner: {
    path: 'M1 4 L1 1 L4 1 M8 1 L11 1 L11 4 M11 8 L11 11 L8 11 M4 11 L1 11 L1 8',
    strokeOnly: true,
    defaultScale: 1.5,
  },
  photoTriangle: {
    path: 'M1 1 L5 1 L1 5 Z',
    strokeOnly: false,
    defaultScale: 1,
  },
  polaroidHint: {
    path: 'M2 1 L10 1 L10 11 L2 11 Z M2 8 L10 8',
    strokeOnly: true,
    defaultScale: 1.3,
  },
  splatterCluster: {
    path: 'M3 3 m-1 0 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0 M7 2 m-0.7 0 a0.7 0.7 0 1 0 1.4 0 a0.7 0.7 0 1 0 -1.4 0 M5 6 m-1.2 0 a1.2 1.2 0 1 0 2.4 0 a1.2 1.2 0 1 0 -2.4 0 M9 5 m-0.5 0 a0.5 0.5 0 1 0 1 0 a0.5 0.5 0 1 0 -1 0 M4 9 m-0.8 0 a0.8 0.8 0 1 0 1.6 0 a0.8 0.8 0 1 0 -1.6 0',
    strokeOnly: false,
    defaultScale: 1.5,
  },

  // ========== LINKS SYMBOLS ==========
  labelTag: {
    path: 'M1 3 L8 3 L11 6 L8 9 L1 9 Z M3 6 m-1 0 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0',
    strokeOnly: true,
    defaultScale: 1.2,
  },
  stampEdge: {
    path: 'M1 2 Q2 2 2 3 Q2 4 1 4 Q2 4 2 5 Q2 6 1 6 Q2 6 2 7 Q2 8 1 8 Q2 8 2 9 Q2 10 1 10',
    strokeOnly: true,
    defaultScale: 1.5,
  },
  arrowDoodle: {
    path: 'M2 8 Q5 4 10 3 M7 2 L10 3 L9 6',
    strokeOnly: true,
    defaultScale: 1.3,
  },
  tapeEdge: {
    path: 'M1 4 L11 4 L11 8 L1 8 Z M1 4 L3 6 L1 8 M11 4 L9 6 L11 8',
    strokeOnly: true,
    defaultScale: 2,
  },
};

export function getSymbol(type: SymbolType): SymbolDef {
  return symbols[type];
}
