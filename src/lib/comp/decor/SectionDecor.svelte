<script lang="ts">
  import { onMount } from 'svelte';
  import type { SectionVariant, Density } from './decor-presets';
  import { getPreset, getSymbolsForDensity, getDotsForDensity } from './decor-presets';
  import { getSymbol, type SymbolType } from './symbols';

  interface Props {
    variant: SectionVariant;
    density?: Density;
    seed?: number;
    class?: string;
  }

  let {
    variant,
    density = 'low',
    seed = 42,
    class: className = '',
  }: Props = $props();

  let isMobile = $state(false);
  let prefersReducedMotion = $state(false);
  let mounted = $state(false);

  // ========== SEEDED PRNG (mulberry32) ==========
  function mulberry32(a: number) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Create seeded random based on variant + seed (props are stable after mount)
  // svelte-ignore state_referenced_locally
  const variantSeed = variant.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  // svelte-ignore state_referenced_locally
  const rand = mulberry32(seed + variantSeed);

  function randRange(min: number, max: number): number {
    return min + rand() * (max - min);
  }

  // ========== PRESET & CONFIG ==========
  const preset = $derived(getPreset(variant));
  const activeSymbols = $derived(getSymbolsForDensity(preset, density, isMobile));
  const dotCount = $derived(getDotsForDensity(preset, density, isMobile));

  // ========== GENERATE DOTS ==========
  interface Dot {
    x: number;
    y: number;
    size: number;
    opacity: number;
    color: string;
  }

  function generateDots(count: number): Dot[] {
    const dots: Dot[] = [];
    const colors = [preset.colors.primary, preset.colors.secondary, preset.colors.accent, preset.colors.graphite];

    // Generate dots avoiding center region
    for (let i = 0; i < count; i++) {
      let x: number, y: number;
      const region = Math.floor(rand() * 4);
      switch (region) {
        case 0: // top edge
          x = randRange(5, 95);
          y = randRange(3, 18);
          break;
        case 1: // bottom edge
          x = randRange(5, 95);
          y = randRange(82, 97);
          break;
        case 2: // left edge
          x = randRange(3, 15);
          y = randRange(18, 82);
          break;
        default: // right edge
          x = randRange(85, 97);
          y = randRange(18, 82);
      }

      dots.push({
        x,
        y,
        size: randRange(2, 6),
        opacity: randRange(0.15, 0.30),
        color: colors[Math.floor(rand() * colors.length)],
      });
    }

    // Add cluster dots if defined
    if (preset.dots?.clusters) {
      for (const cluster of preset.dots.clusters) {
        for (let i = 0; i < cluster.count; i++) {
          const angle = rand() * Math.PI * 2;
          const dist = rand() * cluster.spread;
          dots.push({
            x: cluster.x + Math.cos(angle) * dist,
            y: cluster.y + Math.sin(angle) * dist,
            size: randRange(cluster.sizeRange[0], cluster.sizeRange[1]),
            opacity: randRange(cluster.opacityRange[0], cluster.opacityRange[1]),
            color: cluster.color || preset.colors.graphite,
          });
        }
      }
    }

    return dots;
  }

  const dots = $derived(generateDots(dotCount));

  // ========== RENDER SYMBOL PATH ==========
  function renderSymbol(type: SymbolType): { path: string; viewBox: string; strokeOnly: boolean } {
    const sym = getSymbol(type);
    return {
      path: sym.path,
      viewBox: sym.viewBox || '0 0 12 12',
      strokeOnly: sym.strokeOnly ?? false,
    };
  }

  // ========== PAINT STROKES (using simple SVG, no perfect-freehand for lighter weight) ==========
  function generateStrokePath(points: [number, number][]): string {
    if (points.length < 2) return '';
    
    let d = `M ${points[0][0]} ${points[0][1]}`;
    
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i];
      const [px, py] = points[i - 1];
      const cx = (px + x) / 2;
      const cy = (py + y) / 2;
      d += ` Q ${px} ${py} ${cx} ${cy}`;
    }
    
    // Final point
    const last = points[points.length - 1];
    d += ` L ${last[0]} ${last[1]}`;
    
    return d;
  }

  // ========== LIFECYCLE ==========
  onMount(() => {
    mounted = true;

    const mobileQuery = window.matchMedia('(max-width: 768px)');
    isMobile = mobileQuery.matches;
    const handleMobileChange = (e: MediaQueryListEvent) => {
      isMobile = e.matches;
    };
    mobileQuery.addEventListener('change', handleMobileChange);

    prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    return () => {
      mobileQuery.removeEventListener('change', handleMobileChange);
    };
  });

  // Opacity multiplier for mobile
  const opacityMult = $derived(isMobile ? 0.7 : 1);
</script>

<div
  class="section-decor section-decor--{variant} {className}"
  aria-hidden="true"
>
  {#if mounted}
    <svg
      class="decor-svg"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <defs>
        <!-- Subtle texture filter -->
        <filter id="decor-grain-{variant}" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.3" />
        </filter>

        <!-- Paint edge filter -->
        <filter id="decor-paint-{variant}" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.5" />
          <feGaussianBlur stdDeviation="0.1" />
        </filter>
      </defs>

      <!-- Layer 1: Paint strokes (if any) -->
      {#if preset.strokes && preset.strokes.length > 0}
        <g class="decor-strokes" filter="url(#decor-paint-{variant})">
          {#each preset.strokes as stroke, i}
            <path
              d={generateStrokePath(stroke.points)}
              fill="none"
              stroke={stroke.color}
              stroke-width={stroke.size * 0.35}
              stroke-linecap="round"
              stroke-linejoin="round"
              opacity={stroke.opacity * opacityMult}
              class:drift-slow={!prefersReducedMotion && i === 0}
            />
          {/each}
        </g>
      {/if}

      <!-- Layer 2: Symbols -->
      <g class="decor-symbols">
        {#each activeSymbols as sym, i}
          {@const symbolDef = renderSymbol(sym.type)}
          {@const baseScale = (sym.scale ?? 1) * (getSymbol(sym.type).defaultScale ?? 1)}
          {@const finalOpacity = (sym.opacity ?? 0.1) * opacityMult}
          {@const symColor = sym.color ?? preset.colors.graphite}
          <g
            transform="translate({sym.x} {sym.y}) rotate({sym.rotation ?? 0}) scale({baseScale * 0.25})"
            class:drift-subtle={!prefersReducedMotion && i % 3 === 0}
          >
            <svg viewBox={symbolDef.viewBox} width="12" height="12" x="-6" y="-6">
              {#if symbolDef.strokeOnly}
                <path
                  d={symbolDef.path}
                  fill="none"
                  stroke={symColor}
                  stroke-width="0.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  opacity={finalOpacity}
                />
              {:else}
                <path
                  d={symbolDef.path}
                  fill={symColor}
                  opacity={finalOpacity}
                />
              {/if}
            </svg>
          </g>
        {/each}
      </g>

      <!-- Layer 3: Dots/Speckles -->
      <g class="decor-dots">
        {#each dots as dot}
          <circle
            cx={dot.x}
            cy={dot.y}
            r={dot.size * 0.14}
            fill={dot.color}
            opacity={dot.opacity * opacityMult}
          />
        {/each}
      </g>
    </svg>
  {/if}
</div>

<style>
  .section-decor {
    position: absolute;
    inset: 0;
    pointer-events: none;
    user-select: none;
    overflow: hidden;
    z-index: 0;
  }

  .decor-svg {
    width: 100%;
    height: 100%;
  }

  /* Subtle drift animations */
  .drift-slow {
    animation: decor-drift-slow 18s ease-in-out infinite alternate;
    transform-origin: center center;
  }

  .drift-subtle {
    animation: decor-drift-subtle 14s ease-in-out infinite alternate;
    transform-origin: center center;
  }

  @keyframes decor-drift-slow {
    0% {
      transform: translate(0, 0);
    }
    100% {
      transform: translate(0.3%, 0.2%);
    }
  }

  @keyframes decor-drift-subtle {
    0% {
      transform: translate(0, 0) rotate(0deg);
    }
    100% {
      transform: translate(0.2%, -0.15%) rotate(0.3deg);
    }
  }

  /* Disable animations for reduced motion */
  @media (prefers-reduced-motion: reduce) {
    .drift-slow,
    .drift-subtle {
      animation: none;
    }
  }

  /* Mobile opacity reduction */
  @media (max-width: 768px) {
    .decor-strokes,
    .decor-symbols,
    .decor-dots {
      opacity: 0.85;
    }
  }

  @media (max-width: 480px) {
    .decor-strokes,
    .decor-symbols,
    .decor-dots {
      opacity: 0.7;
    }
  }
</style>
