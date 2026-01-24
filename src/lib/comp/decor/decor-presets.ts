/**
 * Per-section preset configurations for SectionDecor.
 * Each variant has unique symbols, colors, and placement rules.
 */

import type { SymbolType } from './symbols';

export type SectionVariant = 'hero' | 'about' | 'lore' | 'schedule' | 'gallery' | 'links';
export type Density = 'low' | 'med';

export interface StrokeConfig {
  points: [number, number][];
  color: string;
  opacity: number;
  size: number;
  thinning?: number;
  smoothing?: number;
}

export interface SymbolPlacement {
  type: SymbolType;
  x: number; // percentage 0-100
  y: number;
  rotation?: number;
  scale?: number;
  opacity?: number;
  color?: string;
}

export interface DotCluster {
  x: number;
  y: number;
  count: number;
  spread: number;
  sizeRange: [number, number];
  opacityRange: [number, number];
  color?: string;
}

export interface SectionPreset {
  name: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    graphite: string;
  };
  symbols: SymbolPlacement[];
  strokes?: StrokeConfig[];
  dots?: {
    count: number;
    clusters?: DotCluster[];
  };
  mobileReduction: number; // 0-1, how much to reduce on mobile
}

const GRAPHITE = '#7a7a7a';

export const presets: Record<SectionVariant, SectionPreset> = {
  // ========== HERO (subtle, clean) ==========
  hero: {
    name: 'Hero',
    colors: {
      primary: '#6B8FB3',
      secondary: '#9b8bb8',
      accent: '#e07b67',
      graphite: GRAPHITE,
    },
    symbols: [
      // Staff arc gestures (1-2)
      { type: 'staffArc', x: 82, y: 10, rotation: -5, scale: 2.2, opacity: 0.18 },
      { type: 'staffArc', x: 6, y: 85, rotation: 8, scale: 1.8, opacity: 0.15 },
      // Sparkle stars (2-4)
      { type: 'sparkle4', x: 92, y: 22, rotation: 15, scale: 2.0, opacity: 0.28 },
      { type: 'sparkle6', x: 4, y: 32, rotation: -8, scale: 1.8, opacity: 0.24 },
      { type: 'sparkle4', x: 88, y: 75, rotation: 22, scale: 1.5, opacity: 0.22 },
      { type: 'sparkle6', x: 15, y: 60, rotation: 10, scale: 1.4, opacity: 0.20 },
      // Flourish
      { type: 'flourish', x: 10, y: 90, rotation: -12, scale: 2.5, opacity: 0.16 },
    ],
    dots: {
      count: 28,
    },
    mobileReduction: 0.4,
  },

  // ========== ABOUT / Character Sheet (richer) ==========
  about: {
    name: 'About',
    colors: {
      primary: '#6B8FB3',
      secondary: '#7FAE8B',
      accent: '#C98AA0',
      graphite: GRAPHITE,
    },
    symbols: [
      // Music: noteheads + quaver ticks (2-5)
      { type: 'noteHead', x: 6, y: 15, rotation: 10, scale: 2.2, opacity: 0.28 },
      { type: 'quaverTick', x: 92, y: 12, rotation: -8, scale: 2.0, opacity: 0.26 },
      { type: 'noteHead', x: 88, y: 82, rotation: 15, scale: 1.8, opacity: 0.24 },
      { type: 'quaverTick', x: 8, y: 70, rotation: 5, scale: 1.6, opacity: 0.22 },
      // Art: brush tip, pencil hatch, palette swatch
      { type: 'brushTip', x: 4, y: 45, rotation: -20, scale: 2.4, opacity: 0.22 },
      { type: 'pencilHatch', x: 94, y: 40, rotation: 5, scale: 2.0, opacity: 0.20 },
      { type: 'paletteSwatch', x: 8, y: 88, rotation: -3, scale: 2.5, opacity: 0.18, color: '#C98AA0' },
      { type: 'paletteSwatch', x: 90, y: 60, rotation: 6, scale: 2.0, opacity: 0.15, color: '#7FAE8B' },
      // Stationery: paperclip
      { type: 'paperclip', x: 92, y: 75, rotation: 12, scale: 2.2, opacity: 0.24 },
    ],
    strokes: [
      {
        points: [[3, 18], [12, 22], [22, 17], [32, 24], [40, 20]],
        color: '#6B8FB3',
        opacity: 0.22,
        size: 32,
      },
      {
        points: [[70, 78], [80, 82], [92, 76]],
        color: '#7FAE8B',
        opacity: 0.18,
        size: 26,
      },
      {
        points: [[85, 10], [92, 18], [88, 28]],
        color: '#C98AA0',
        opacity: 0.16,
        size: 20,
      },
    ],
    dots: {
      count: 40,
    },
    mobileReduction: 0.35,
  },

  // ========== LORE (mysterious, bookish) ==========
  lore: {
    name: 'Lore',
    colors: {
      primary: '#4A5A6A',
      secondary: '#C9A857',
      accent: '#D4918C',
      graphite: GRAPHITE,
    },
    symbols: [
      // Asterisk stars (like footnote marks)
      { type: 'asteriskStar', x: 92, y: 10, rotation: 0, scale: 1.8, opacity: 0.28 },
      { type: 'asteriskStar', x: 5, y: 25, rotation: 15, scale: 1.6, opacity: 0.25 },
      { type: 'asteriskStar', x: 88, y: 72, rotation: -10, scale: 1.4, opacity: 0.22 },
      { type: 'asteriskStar', x: 10, y: 80, rotation: 8, scale: 1.5, opacity: 0.20 },
      // Margin brackets + underline strokes
      { type: 'marginBracket', x: 3, y: 45, rotation: 0, scale: 2.4, opacity: 0.20 },
      { type: 'marginBracket', x: 96, y: 55, rotation: 180, scale: 2.0, opacity: 0.18 },
      { type: 'underlineStroke', x: 82, y: 32, rotation: -5, scale: 3.0, opacity: 0.18 },
      { type: 'underlineStroke', x: 15, y: 90, rotation: 3, scale: 2.5, opacity: 0.16 },
      // Ink blot (subtle)
      { type: 'inkBlot', x: 6, y: 65, rotation: 20, scale: 2.5, opacity: 0.14 },
    ],
    dots: {
      count: 30,
      clusters: [
        // Constellation cluster
        { x: 90, y: 50, count: 12, spread: 12, sizeRange: [2, 5], opacityRange: [0.18, 0.32] },
        { x: 8, y: 40, count: 8, spread: 10, sizeRange: [1.5, 4], opacityRange: [0.15, 0.28] },
      ],
    },
    mobileReduction: 0.4,
  },

  // ========== SCHEDULE (practical, rhythmic) ==========
  schedule: {
    name: 'Schedule',
    colors: {
      primary: '#6B8FB3',
      secondary: '#C9B06E',
      accent: '#7FAE8B',
      graphite: GRAPHITE,
    },
    symbols: [
      // Checkboxes + bullet dots
      { type: 'checkbox', x: 4, y: 12, rotation: 2, scale: 1.8, opacity: 0.25 },
      { type: 'bulletDot', x: 6, y: 40, rotation: 0, scale: 2.0, opacity: 0.28 },
      { type: 'checkbox', x: 92, y: 78, rotation: -3, scale: 1.6, opacity: 0.22 },
      { type: 'bulletDot', x: 94, y: 50, rotation: 0, scale: 1.8, opacity: 0.24 },
      // Clock ticks
      { type: 'clockTick', x: 90, y: 18, rotation: 0, scale: 2.0, opacity: 0.22 },
      { type: 'clockTick', x: 8, y: 85, rotation: 15, scale: 1.6, opacity: 0.18 },
      // Highlighter swipes (thin dividers)
      { type: 'highlighterSwipe', x: 50, y: 4, rotation: 0, scale: 3.5, opacity: 0.12, color: '#C9B06E' },
      { type: 'highlighterSwipe', x: 50, y: 96, rotation: 0, scale: 3.0, opacity: 0.10, color: '#7FAE8B' },
    ],
    dots: {
      count: 24,
    },
    mobileReduction: 0.45,
  },

  // ========== GALLERY (visual, playful) ==========
  gallery: {
    name: 'Gallery',
    colors: {
      primary: '#9b8bb8',
      secondary: '#e07b67',
      accent: '#6B8FB3',
      graphite: GRAPHITE,
    },
    symbols: [
      // Frame corner marks (crop marks)
      { type: 'cropCorner', x: 4, y: 6, rotation: 0, scale: 2.4, opacity: 0.25 },
      { type: 'cropCorner', x: 92, y: 90, rotation: 180, scale: 2.0, opacity: 0.22 },
      { type: 'cropCorner', x: 94, y: 8, rotation: 90, scale: 1.8, opacity: 0.20 },
      { type: 'cropCorner', x: 6, y: 88, rotation: -90, scale: 1.6, opacity: 0.18 },
      // Photo corner triangles
      { type: 'photoTriangle', x: 88, y: 10, rotation: 0, scale: 2.2, opacity: 0.24 },
      { type: 'photoTriangle', x: 6, y: 82, rotation: 180, scale: 2.0, opacity: 0.22 },
      { type: 'photoTriangle', x: 92, y: 45, rotation: 90, scale: 1.8, opacity: 0.20 },
      // Polaroid hint
      { type: 'polaroidHint', x: 5, y: 35, rotation: -8, scale: 2.4, opacity: 0.18 },
      // Splatter clusters
      { type: 'splatterCluster', x: 88, y: 55, rotation: 15, scale: 2.6, opacity: 0.24 },
      { type: 'splatterCluster', x: 10, y: 65, rotation: -20, scale: 2.2, opacity: 0.20 },
      { type: 'splatterCluster', x: 50, y: 8, rotation: 5, scale: 1.8, opacity: 0.18 },
    ],
    strokes: [
      {
        points: [[5, 22], [15, 28], [28, 22], [38, 30]],
        color: '#9b8bb8',
        opacity: 0.20,
        size: 24,
      },
      {
        points: [[70, 85], [82, 80], [92, 88]],
        color: '#e07b67',
        opacity: 0.16,
        size: 18,
      },
    ],
    dots: {
      count: 45,
    },
    mobileReduction: 0.4,
  },

  // ========== LINKS (scrapbook vibes) ==========
  links: {
    name: 'Links',
    colors: {
      primary: '#C98AA0',
      secondary: '#7FAE8B',
      accent: '#C9B06E',
      graphite: GRAPHITE,
    },
    symbols: [
      // Label tags
      { type: 'labelTag', x: 6, y: 12, rotation: -5, scale: 2.4, opacity: 0.26 },
      { type: 'labelTag', x: 88, y: 82, rotation: 8, scale: 2.0, opacity: 0.22 },
      { type: 'labelTag', x: 92, y: 35, rotation: -12, scale: 1.8, opacity: 0.20 },
      // Stamp perforation edge
      { type: 'stampEdge', x: 4, y: 50, rotation: 0, scale: 2.6, opacity: 0.18 },
      { type: 'stampEdge', x: 96, y: 65, rotation: 180, scale: 2.2, opacity: 0.16 },
      // Arrow doodles
      { type: 'arrowDoodle', x: 90, y: 22, rotation: -15, scale: 2.2, opacity: 0.26 },
      { type: 'arrowDoodle', x: 8, y: 80, rotation: 160, scale: 1.8, opacity: 0.22 },
      { type: 'arrowDoodle', x: 85, y: 70, rotation: -45, scale: 1.6, opacity: 0.20 },
      // Tape edge hint
      { type: 'tapeEdge', x: 5, y: 30, rotation: 0, scale: 2.0, opacity: 0.14 },
      { type: 'tapeEdge', x: 92, y: 88, rotation: 0, scale: 1.8, opacity: 0.12 },
    ],
    dots: {
      count: 35,
    },
    mobileReduction: 0.4,
  },
};

export function getPreset(variant: SectionVariant): SectionPreset {
  return presets[variant];
}

export function getSymbolsForDensity(
  preset: SectionPreset,
  density: Density,
  isMobile: boolean
): SymbolPlacement[] {
  const symbols = [...preset.symbols];
  
  if (isMobile) {
    // Reduce by mobile reduction factor
    const keepCount = Math.ceil(symbols.length * (1 - preset.mobileReduction));
    return symbols.slice(0, keepCount);
  }
  
  if (density === 'low') {
    // Keep ~70% of symbols
    const keepCount = Math.ceil(symbols.length * 0.7);
    return symbols.slice(0, keepCount);
  }
  
  return symbols;
}

export function getDotsForDensity(
  preset: SectionPreset,
  density: Density,
  isMobile: boolean
): number {
  const baseDots = preset.dots?.count ?? 0;
  
  if (isMobile) {
    return Math.ceil(baseDots * 0.4);
  }
  
  if (density === 'low') {
    return Math.ceil(baseDots * 0.6);
  }
  
  return baseDots;
}
