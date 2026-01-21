// Effects tuning constants
export const EFFECTS_CONFIG = {
  // SketchLine
  sketchLine: {
    strokeWidth: 2.5,
    strokeOpacity: 0.35,
    underlineDuration: 600,
    dividerDuration: 400,
    cornerDuration: 500,
    wobbleAmount: 2,
  },
  
  // BrushSwipe
  brushSwipe: {
    opacity: 0.15,
    duration: 800,
    colors: {
      coral: '#E07B67',
      lavender: '#B8A9C9',
      blue: '#6B9BD2',
      pink: '#F8BBD9',
    }
  },
  
  // PaintDrops
  paintDrops: {
    count: 10,
    minSize: 40,
    maxSize: 100,
    opacity: 0.08,
    driftSpeed: 0.15,
    jitterAmount: 0.3,
    mergeDistance: 50,
    mergedMaxSize: 140,
    fps: 30,
    colors: [
      '#E07B67', // coral
      '#B8A9C9', // lavender
      '#6B9BD2', // blue
      '#F8BBD9', // pink
      '#A8D5BA', // mint
      '#F5D89A', // gold
    ]
  },
  
  // CursorTool
  cursorTool: {
    trailLength: 3,
    trailFadeDuration: 150,
    strokeWidth: 2,
    opacity: 0.4,
  }
} as const;

// Color mixing utility
export function mixColors(colorA: string, colorB: string, ratio = 0.5): string {
  const parseHex = (hex: string) => {
    const h = hex.replace('#', '');
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  };
  
  const a = parseHex(colorA);
  const b = parseHex(colorB);
  
  const r = Math.round(a.r * (1 - ratio) + b.r * ratio);
  const g = Math.round(a.g * (1 - ratio) + b.g * ratio);
  const bl = Math.round(a.b * (1 - ratio) + b.b * ratio);
  
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

// Check reduced motion preference
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Check if touch device
export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}
