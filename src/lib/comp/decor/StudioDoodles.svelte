<script lang="ts">
  import { onMount } from 'svelte';
  import getStroke from 'perfect-freehand';

  interface Props {
    class?: string;
    seed?: number;
  }

  let { class: className = '', seed = 42 }: Props = $props();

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

  const rand = mulberry32(seed);

  // Helper to get random in range
  function randRange(min: number, max: number): number {
    return min + rand() * (max - min);
  }

  // Helper to pick random from array
  function randPick<T>(arr: T[]): T {
    return arr[Math.floor(rand() * arr.length)];
  }

  // ========== COLOR PALETTE ==========
  const colors = {
    blue: '#6B8FB3',
    green: '#7FAE8B',
    pink: '#C98AA0',
    ochre: '#C9B06E',
    graphite: '#8B8B8B',
  };

  // ========== STROKE CONFIGURATION ==========
  interface StrokeConfig {
    points: [number, number][];
    color: string;
    opacity: number;
    size: number;
    thinning: number;
    smoothing: number;
    streamline: number;
  }

  // Define strokes in normalized coordinates (0-100)
  const strokeConfigs: StrokeConfig[] = [
    // Large blue wash - top left area
    {
      points: [
        [5, 15], [12, 18], [20, 16], [28, 20], [35, 18], [40, 22],
      ],
      color: colors.blue,
      opacity: 0.14,
      size: 28,
      thinning: 0.3,
      smoothing: 0.7,
      streamline: 0.6,
    },
    // Green stroke - bottom right
    {
      points: [
        [65, 78], [72, 82], [80, 79], [88, 84], [95, 80],
      ],
      color: colors.green,
      opacity: 0.12,
      size: 22,
      thinning: 0.4,
      smoothing: 0.6,
      streamline: 0.5,
    },
    // Pink accent - top right
    {
      points: [
        [75, 8], [82, 12], [88, 9], [94, 14],
      ],
      color: colors.pink,
      opacity: 0.16,
      size: 18,
      thinning: 0.35,
      smoothing: 0.65,
      streamline: 0.55,
    },
    // Ochre wash - bottom left
    {
      points: [
        [8, 75], [15, 80], [22, 77], [30, 82],
      ],
      color: colors.ochre,
      opacity: 0.13,
      size: 20,
      thinning: 0.38,
      smoothing: 0.6,
      streamline: 0.5,
    },
    // Secondary blue - mid right
    {
      points: [
        [85, 40], [90, 45], [93, 50], [88, 55],
      ],
      color: colors.blue,
      opacity: 0.10,
      size: 16,
      thinning: 0.45,
      smoothing: 0.5,
      streamline: 0.4,
    },
  ];

  // ========== MUSIC MARKS CONFIGURATION ==========
  interface StaffConfig {
    x: number;
    y: number;
    width: number;
    rotation: number;
    curve: number;
    opacity: number;
  }

  interface PhraseArcConfig {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    curve: number;
    opacity: number;
  }

  interface MicroNoteConfig {
    x: number;
    y: number;
    type: 'note' | 'quaver' | 'tick';
    rotation: number;
    opacity: number;
    scale: number;
  }

  const staffConfigs: StaffConfig[] = [
    { x: 60, y: 12, width: 25, rotation: -8, curve: 3, opacity: 0.08 },
    { x: 10, y: 88, width: 20, rotation: 5, curve: -2, opacity: 0.07 },
  ];

  const phraseArcs: PhraseArcConfig[] = [
    { x1: 78, y1: 65, x2: 95, y2: 72, curve: -12, opacity: 0.09 },
    { x1: 3, y1: 45, x2: 18, y2: 52, curve: 8, opacity: 0.08 },
  ];

  const microNotes: MicroNoteConfig[] = [
    { x: 70, y: 18, type: 'note', rotation: 15, opacity: 0.12, scale: 1 },
    { x: 88, y: 15, type: 'quaver', rotation: -10, opacity: 0.10, scale: 0.9 },
    { x: 25, y: 85, type: 'tick', rotation: 20, opacity: 0.11, scale: 1.1 },
    { x: 5, y: 50, type: 'note', rotation: -5, opacity: 0.09, scale: 0.85 },
  ];

  // ========== PENCIL DOODLES CONFIGURATION ==========
  interface DoodleConfig {
    x: number;
    y: number;
    type: 'star' | 'sparkle' | 'x' | 'loop' | 'crosshatch';
    rotation: number;
    opacity: number;
    scale: number;
  }

  const doodleConfigs: DoodleConfig[] = [
    { x: 92, y: 25, type: 'star', rotation: 12, opacity: 0.15, scale: 1 },
    { x: 8, y: 30, type: 'sparkle', rotation: -8, opacity: 0.12, scale: 0.9 },
    { x: 85, y: 88, type: 'x', rotation: 5, opacity: 0.10, scale: 1.1 },
    { x: 15, y: 65, type: 'loop', rotation: -15, opacity: 0.11, scale: 1 },
    { x: 95, y: 55, type: 'crosshatch', rotation: 8, opacity: 0.09, scale: 0.85 },
    { x: 5, y: 92, type: 'star', rotation: 20, opacity: 0.13, scale: 0.8 },
    { x: 50, y: 5, type: 'sparkle', rotation: -12, opacity: 0.10, scale: 1.05 },
    { x: 45, y: 95, type: 'x', rotation: 15, opacity: 0.08, scale: 0.9 },
  ];

  // ========== SPLATTER DOTS ==========
  interface DotConfig {
    x: number;
    y: number;
    size: number;
    opacity: number;
    color: string;
  }

  // Generate dots with seeded randomness
  function generateDots(count: number): DotConfig[] {
    const dots: DotConfig[] = [];
    const colorKeys = Object.keys(colors) as (keyof typeof colors)[];

    for (let i = 0; i < count; i++) {
      // Avoid center region (20-80% x, 25-75% y) - keep dots at edges
      let x: number, y: number;
      const region = Math.floor(rand() * 4);
      switch (region) {
        case 0: // top
          x = randRange(5, 95);
          y = randRange(3, 20);
          break;
        case 1: // bottom
          x = randRange(5, 95);
          y = randRange(80, 97);
          break;
        case 2: // left
          x = randRange(3, 18);
          y = randRange(20, 80);
          break;
        default: // right
          x = randRange(82, 97);
          y = randRange(20, 80);
      }

      dots.push({
        x,
        y,
        size: randRange(1, 5),
        opacity: randRange(0.08, 0.16),
        color: colors[randPick(colorKeys)],
      });
    }
    return dots;
  }

  const dotConfigs = generateDots(24);

  // ========== PERFECT-FREEHAND STROKE RENDERING ==========
  function getSvgPathFromStroke(stroke: number[][]): string {
    if (!stroke.length) return '';

    const d = stroke.reduce(
      (acc, [x0, y0], i, arr) => {
        const [x1, y1] = arr[(i + 1) % arr.length];
        acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
        return acc;
      },
      ['M', ...stroke[0], 'Q']
    );

    d.push('Z');
    return d.join(' ');
  }

  function renderStroke(config: StrokeConfig, width: number, height: number): string {
    const scaledPoints = config.points.map(
      ([x, y]) => [x * width / 100, y * height / 100] as [number, number]
    );

    const stroke = getStroke(scaledPoints, {
      size: config.size,
      thinning: config.thinning,
      smoothing: config.smoothing,
      streamline: config.streamline,
      simulatePressure: true,
    });

    return getSvgPathFromStroke(stroke);
  }

  // ========== MUSIC STAFF PATH GENERATOR ==========
  function renderStaff(config: StaffConfig, width: number, height: number): string {
    const x = config.x * width / 100;
    const y = config.y * height / 100;
    const w = config.width * width / 100;
    const lineSpacing = 4;
    const lines: string[] = [];

    for (let i = 0; i < 5; i++) {
      const yOffset = i * lineSpacing;
      const curveOffset = config.curve * Math.sin((i / 4) * Math.PI);
      lines.push(`M ${x} ${y + yOffset + curveOffset} Q ${x + w / 2} ${y + yOffset + config.curve} ${x + w} ${y + yOffset - curveOffset}`);
    }

    return lines.join(' ');
  }

  // ========== PHRASE ARC PATH ==========
  function renderPhraseArc(config: PhraseArcConfig, width: number, height: number): string {
    const x1 = config.x1 * width / 100;
    const y1 = config.y1 * height / 100;
    const x2 = config.x2 * width / 100;
    const y2 = config.y2 * height / 100;
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2 + config.curve;

    return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
  }

  // ========== MICRO NOTE SVG PATHS ==========
  function getMicroNotePath(type: 'note' | 'quaver' | 'tick'): string {
    switch (type) {
      case 'note':
        return 'M 4 8 C 4 6 6 5 8 6 C 10 7 10 9 8 10 C 6 11 4 10 4 8 M 10 6 L 10 0';
      case 'quaver':
        return 'M 4 8 C 4 6 6 5 8 6 C 10 7 10 9 8 10 C 6 11 4 10 4 8 M 10 6 L 10 0 Q 14 2 12 5';
      case 'tick':
        return 'M 0 4 L 3 6 L 2 8 M 6 3 L 7 7';
    }
  }

  // ========== DOODLE SVG PATHS ==========
  function getDoodlePath(type: 'star' | 'sparkle' | 'x' | 'loop' | 'crosshatch'): string {
    switch (type) {
      case 'star':
        return 'M 6 0 L 7.5 4 L 12 4.5 L 8.5 7.5 L 9.5 12 L 6 9.5 L 2.5 12 L 3.5 7.5 L 0 4.5 L 4.5 4 Z';
      case 'sparkle':
        return 'M 6 0 L 6 12 M 0 6 L 12 6 M 2 2 L 10 10 M 10 2 L 2 10';
      case 'x':
        return 'M 1 1 L 9 9 M 9 1 L 1 9';
      case 'loop':
        return 'M 0 6 Q 3 0 6 6 Q 9 12 12 6 Q 9 0 6 6';
      case 'crosshatch':
        return 'M 0 0 L 10 10 M 3 0 L 10 7 M 0 3 L 7 10 M 10 0 L 0 10 M 7 0 L 0 7 M 10 3 L 3 10';
    }
  }

  // ========== LIFECYCLE ==========
  onMount(() => {
    mounted = true;

    // Check mobile
    const mobileQuery = window.matchMedia('(max-width: 768px)');
    isMobile = mobileQuery.matches;
    const handleMobileChange = (e: MediaQueryListEvent) => {
      isMobile = e.matches;
    };
    mobileQuery.addEventListener('change', handleMobileChange);

    // Check reduced motion
    prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    return () => {
      mobileQuery.removeEventListener('change', handleMobileChange);
    };
  });

  // ========== DERIVED CONFIGS FOR MOBILE ==========
  let activeStrokes = $derived(isMobile ? strokeConfigs.slice(0, 3) : strokeConfigs);
  let activeStaffs = $derived(isMobile ? staffConfigs.slice(0, 1) : staffConfigs);
  let activePhraseArcs = $derived(isMobile ? phraseArcs.slice(0, 1) : phraseArcs);
  let activeMicroNotes = $derived(isMobile ? microNotes.slice(0, 2) : microNotes);
  let activeDoodles = $derived(isMobile ? doodleConfigs.slice(0, 4) : doodleConfigs);
  let activeDots = $derived(isMobile ? dotConfigs.slice(0, 12) : dotConfigs);
  let opacityMultiplier = $derived(isMobile ? 0.7 : 1);
</script>

<div
  class="studio-doodles {className}"
  aria-hidden="true"
>
  {#if mounted}
    <svg
      class="doodles-svg"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <!-- SVG Filters for texture -->
      <defs>
        <!-- Watercolor edge texture -->
        <filter id="watercolor-edge" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="0.15" />
        </filter>

        <!-- Subtle grain for pencil -->
        <filter id="pencil-grain" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.5" />
        </filter>
      </defs>

      <!-- Layer 1: Paint Strokes -->
      <g class="paint-strokes" filter="url(#watercolor-edge)">
        {#each activeStrokes as stroke, i}
          <path
            d={renderStroke(stroke, 100, 100)}
            fill={stroke.color}
            opacity={stroke.opacity * opacityMultiplier}
            class="paint-stroke"
            class:drift-slow={!prefersReducedMotion && i === 0}
          />
        {/each}
      </g>

      <!-- Layer 2: Music Marks -->
      <g class="music-marks">
        <!-- Staff lines -->
        {#each activeStaffs as staff}
          <g transform="rotate({staff.rotation} {staff.x} {staff.y})">
            <path
              d={renderStaff(staff, 100, 100)}
              fill="none"
              stroke={colors.graphite}
              stroke-width="0.15"
              opacity={staff.opacity * opacityMultiplier}
              stroke-linecap="round"
            />
          </g>
        {/each}

        <!-- Phrase arcs -->
        {#each activePhraseArcs as arc}
          <path
            d={renderPhraseArc(arc, 100, 100)}
            fill="none"
            stroke={colors.graphite}
            stroke-width="0.2"
            opacity={arc.opacity * opacityMultiplier}
            stroke-linecap="round"
            class:drift-subtle={!prefersReducedMotion}
          />
        {/each}

        <!-- Micro notes -->
        {#each activeMicroNotes as note}
          <g
            transform="translate({note.x} {note.y}) rotate({note.rotation}) scale({note.scale * 0.12})"
          >
            <path
              d={getMicroNotePath(note.type)}
              fill="none"
              stroke={colors.graphite}
              stroke-width="1"
              opacity={note.opacity * opacityMultiplier}
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </g>
        {/each}
      </g>

      <!-- Layer 3: Pencil Doodles -->
      <g class="pencil-doodles" filter="url(#pencil-grain)">
        {#each activeDoodles as doodle}
          <g
            transform="translate({doodle.x} {doodle.y}) rotate({doodle.rotation}) scale({doodle.scale * 0.1})"
          >
            <path
              d={getDoodlePath(doodle.type)}
              fill="none"
              stroke={colors.graphite}
              stroke-width="0.8"
              opacity={doodle.opacity * opacityMultiplier}
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </g>
        {/each}
      </g>

      <!-- Layer 4: Splatter Dots -->
      <g class="splatter-dots">
        {#each activeDots as dot}
          <circle
            cx={dot.x}
            cy={dot.y}
            r={dot.size * 0.08}
            fill={dot.color}
            opacity={dot.opacity * opacityMultiplier}
          />
        {/each}
      </g>
    </svg>
  {/if}
</div>

<style>
  .studio-doodles {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    z-index: 0;
  }

  .doodles-svg {
    width: 100%;
    height: 100%;
  }

  /* Subtle drift animation for select elements */
  .drift-slow {
    animation: drift-slow 16s ease-in-out infinite alternate;
    transform-origin: center center;
  }

  .drift-subtle {
    animation: drift-subtle 12s ease-in-out infinite alternate;
    transform-origin: center center;
  }

  @keyframes drift-slow {
    0% {
      transform: translate(0, 0) rotate(0deg);
    }
    100% {
      transform: translate(0.5%, 0.3%) rotate(0.5deg);
    }
  }

  @keyframes drift-subtle {
    0% {
      transform: translate(0, 0);
    }
    100% {
      transform: translate(0.3%, -0.2%);
    }
  }

  /* Disable animations for reduced motion */
  @media (prefers-reduced-motion: reduce) {
    .drift-slow,
    .drift-subtle {
      animation: none;
    }
  }

  /* Mobile: reduce visual complexity via opacity in CSS */
  @media (max-width: 768px) {
    .paint-strokes,
    .music-marks,
    .pencil-doodles,
    .splatter-dots {
      opacity: 0.85;
    }
  }

  @media (max-width: 480px) {
    .paint-strokes,
    .music-marks,
    .pencil-doodles,
    .splatter-dots {
      opacity: 0.7;
    }
  }
</style>
