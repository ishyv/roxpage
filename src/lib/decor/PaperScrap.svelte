<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { spring } from 'svelte/motion';
  import interact from 'interactjs';

  /**
   * PaperScrap – A draggable paper scrap with torn/crumpled visuals
   * Uses interactjs for dragging with inertia and bounds restriction
   */

  // Paper shape variants with SVG clip paths
  const SHAPE_VARIANTS = {
    torn_top: `polygon(
      0% 8%, 5% 2%, 12% 6%, 18% 0%, 25% 4%, 32% 1%, 40% 5%, 48% 0%, 55% 3%, 62% 0%, 70% 4%, 78% 1%, 85% 5%, 92% 2%, 100% 6%,
      100% 100%, 0% 100%
    )`,
    torn_side: `polygon(
      0% 0%, 100% 0%, 100% 100%, 0% 100%,
      0% 92%, 3% 85%, 0% 78%, 4% 70%, 0% 62%, 2% 55%, 0% 48%, 3% 40%, 0% 32%, 5% 25%, 0% 18%, 2% 10%, 0% 0%
    )`,
    ripped_corner: `polygon(
      0% 0%, 75% 0%, 80% 5%, 85% 2%, 90% 8%, 95% 4%, 100% 12%,
      100% 100%, 0% 100%
    )`,
    crumple_fold: `polygon(
      2% 0%, 98% 0%, 100% 3%, 98% 8%, 100% 100%,
      95% 97%, 5% 100%, 0% 95%, 3% 90%, 0% 3%
    )`,
    notebook_rip: `polygon(
      0% 0%, 8% 0%,
      8% 8%, 8% 12%,
      8% 25%, 8% 28%,
      8% 42%, 8% 45%,
      8% 58%, 8% 62%,
      8% 75%, 8% 78%,
      8% 92%, 100% 92%, 100% 100%, 0% 100%
    )`,
    angled_cut: `polygon(
      0% 0%, 100% 0%, 100% 85%, 90% 100%, 0% 100%
    )`,
    wavy_edge: `polygon(
      0% 0%, 100% 0%, 100% 100%,
      95% 97%, 90% 100%, 85% 96%, 80% 100%, 75% 97%, 70% 100%, 65% 96%, 60% 100%, 55% 97%, 50% 100%, 45% 96%, 40% 100%, 35% 97%, 30% 100%, 25% 96%, 20% 100%, 15% 97%, 10% 100%, 5% 96%, 0% 100%
    )`,
    double_tear: `polygon(
      0% 5%, 5% 0%, 12% 4%, 18% 1%, 25% 5%, 32% 0%, 40% 4%, 100% 0%,
      100% 95%, 95% 100%, 88% 96%, 82% 99%, 75% 95%, 68% 100%, 60% 96%, 0% 100%
    )`
  } as const;

  type ShapeVariant = keyof typeof SHAPE_VARIANTS;

  // Tint presets using theme tokens
  const TINT_PRESETS = {
    paper: 'var(--color-paper)',
    yellow: 'var(--color-postit-yellow)',
    pink: 'var(--color-postit-pink)',
    blue: 'var(--color-postit-blue)',
    green: 'var(--color-postit-green)',
    orange: 'var(--color-postit-orange)',
    warm: 'var(--color-paper-warm)'
  } as const;

  type TintPreset = keyof typeof TINT_PRESETS;

  // Decoration types
  type DecorationType = 'none' | 'tape' | 'paperclip' | 'crease';

  interface Props {
    id: string;
    variant?: ShapeVariant;
    tint?: TintPreset;
    text?: string;
    x?: number;
    y?: number;
    rotation?: number;
    zIndex?: number;
    decoration?: DecorationType;
    showRules?: boolean;
    vx?: number;
    vy?: number;
    onDragStart?: (id: string) => void;
    onDragMove?: (id: string, x: number, y: number) => void;
    onDragEnd?: (id: string, x: number, y: number, rotation: number) => void;
    onMount?: (id: string, element: HTMLElement) => void;
    onRemove?: (id: string) => void;
  }

  let {
    id,
    variant = 'torn_top',
    tint = 'paper',
    text = '',
    x = 100,
    y = 100,
    rotation = 0,
    zIndex = 10,
    decoration = 'none',
    showRules = false,
    vx = 0,
    vy = 0,
    onDragStart,
    onDragMove,
    onDragEnd,
    onMount: onMountCallback,
    onRemove
  }: Props = $props();

  // Derived visual tilt based on velocity
  const tiltX = $derived(Math.min(Math.max(vx / 20, -15), 15));
  const tiltY = $derived(Math.min(Math.max(vy / 20, -15), 15));
  const lift = $derived(Math.min(Math.sqrt(vx*vx + vy*vy) / 50, 4));

  let scrapElement: HTMLElement;
  let isDragging = $state(false);
  let prefersReducedMotion = $state(false);
  let interactable: ReturnType<typeof interact> | null = null;

  // Spring for smooth settle animation
  const settleSpring = spring({ scale: 1, rotate: 0 }, {
    stiffness: 0.15,
    damping: 0.7
  });

  // Current transform state - use getters to access reactive props
  let currentX = $state(0);
  let currentY = $state(0);
  let currentRotation = $state(0);
  let currentZIndex = $state(10);
  let initialized = $state(false);

  // Derive clip path from variant
  const clipPath = $derived(SHAPE_VARIANTS[variant] || SHAPE_VARIANTS.torn_top);
  const backgroundColor = $derived(TINT_PRESETS[tint] || TINT_PRESETS.paper);

  onMount(() => {
    prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!scrapElement) return;

    // Configure interactjs
    interactable = interact(scrapElement).draggable({
      inertia: false,
      autoScroll: false,
      modifiers: [
        interact.modifiers.restrictRect({
          restriction: 'parent',
          endOnly: true
        })
      ],
      listeners: {
        start: () => {
          isDragging = true;
          currentZIndex = 1000; // Bring to front
          onDragStart?.(id);
          
          if (!prefersReducedMotion) {
            settleSpring.set({ scale: 1.02, rotate: currentRotation });
          }
        },
        move: (event) => {
          currentX += event.dx;
          currentY += event.dy;
          // Notify physics of position update
          onDragMove?.(id, currentX, currentY);
        },
        end: () => {
          isDragging = false;
          
          // Settle animation
          if (!prefersReducedMotion) {
            // Small bounce settle
            settleSpring.set({ scale: 0.98, rotate: currentRotation }).then(() => {
              settleSpring.set({ scale: 1, rotate: currentRotation });
            });
          }
          
          // Snap rotation to nearest preset angle
          const presetAngles = [-4, -2, -1, 0, 1, 2, 3, 4];
          const nearestAngle = presetAngles.reduce((prev, curr) =>
            Math.abs(curr - currentRotation) < Math.abs(prev - currentRotation) ? curr : prev
          );
          
          if (!prefersReducedMotion) {
            currentRotation = nearestAngle;
          }
          
          onDragEnd?.(id, currentX, currentY, currentRotation);
        }
      }
    });
    
    // Notify parent of element mount for size registration
    onMountCallback?.(id, scrapElement);
  });

  onDestroy(() => {
    if (interactable) {
      interactable.unset();
    }
  });

  // Initialize and sync props to state using $effect.pre for proper ordering
  $effect.pre(() => {
    // Access props through their destructured names to trigger reactivity
    const propX = x;
    const propY = y;
    const propRotation = rotation;
    const propZIndex = zIndex;
    
    if (!initialized) {
      currentX = propX;
      currentY = propY;
      currentRotation = propRotation;
      currentZIndex = propZIndex;
      initialized = true;
    } else if (!isDragging) {
      currentX = propX;
      currentY = propY;
      currentRotation = propRotation;
      currentZIndex = propZIndex;
    }
  });
</script>

<div
  bind:this={scrapElement}
  class="paper-scrap"
  class:dragging={isDragging}
  class:has-rules={showRules}
  class:reduced-motion={prefersReducedMotion}
  data-scrap-id={id}
  style="
    --scrap-x: {currentX}px;
    --scrap-y: {currentY}px;
    --scrap-rotation: {currentRotation}deg;
    --scrap-z: {currentZIndex};
    --scrap-bg: {backgroundColor};
    --clip-path: {clipPath};
    --settle-scale: {$settleSpring.scale};
    --tilt-x: {tiltX}deg;
    --tilt-y: {tiltY}deg;
    --lift: {1 + lift / 100};
    --v-shadow: {Math.max(2, 4 + lift)}px;
  "
  role="button"
  tabindex="0"
  aria-label="Draggable paper scrap"
>
  <div class="scrap-inner">
    <!-- Paper content -->
    {#if showRules}
      <div class="rules-overlay"></div>
    {/if}
    
    {#if text}
      <span class="scrap-text">{text}</span>
    {/if}

    <!-- Decorations -->
    {#if decoration === 'tape'}
      <div class="decoration-tape"></div>
    {:else if decoration === 'paperclip'}
      <svg class="decoration-paperclip" viewBox="0 0 24 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M6 4 C6 2, 8 0, 12 0 C16 0, 18 2, 18 4 L18 40 C18 44, 14 48, 12 48 C10 48, 6 44, 6 40 L6 12 C6 10, 8 8, 10 8 C12 8, 14 10, 14 12 L14 36" 
          stroke="#A8A8A8" stroke-width="1.5" stroke-linecap="round" fill="none"/>
      </svg>
    {:else if decoration === 'crease'}
      <div class="decoration-crease"></div>
    {/if}
  </div>
</div>

<style>
  .paper-scrap {
    position: absolute;
    left: 0;
    top: 0;
    width: 120px;
    height: 100px;
    transform: 
      translate(var(--scrap-x), var(--scrap-y)) 
      rotate(var(--scrap-rotation)) 
      scale(calc(var(--settle-scale, 1) * var(--lift, 1)))
      perspective(600px)
      rotateX(var(--tilt-y, 0deg))
      rotateY(var(--tilt-x, 0deg));
    z-index: var(--scrap-z);
    pointer-events: auto;
    touch-action: none;
    cursor: grab;
    user-select: none;
    transition: box-shadow 0.2s ease, filter 0.2s ease;
    will-change: transform;
    transform-style: preserve-3d;
  }

  .paper-scrap:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .paper-scrap.dragging {
    cursor: grabbing;
    filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.15));
  }

  .paper-scrap.reduced-motion {
    transition: none;
  }

  .scrap-inner {
    width: 100%;
    height: 100%;
    background: var(--scrap-bg);
    clip-path: var(--clip-path);
    position: relative;
    box-shadow: 
      1px var(--v-shadow, 2px) calc(var(--v-shadow, 4px) * 1.5) rgba(0, 0, 0, 0.1),
      0 1px 2px rgba(0, 0, 0, 0.06);
    border: 1px solid rgba(0, 0, 0, 0.04);
    transition: box-shadow 0.2s ease;
  }

  /* Edge highlight effect */
  .scrap-inner::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      135deg,
      rgba(255, 255, 255, 0.4) 0%,
      transparent 30%,
      transparent 70%,
      rgba(0, 0, 0, 0.03) 100%
    );
    clip-path: inherit;
    pointer-events: none;
  }

  /* Paper texture overlay */
  .scrap-inner::after {
    content: '';
    position: absolute;
    inset: 0;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
    opacity: 0.03;
    clip-path: inherit;
    pointer-events: none;
  }

  .paper-scrap.dragging .scrap-inner {
    box-shadow: 
      2px 4px 12px rgba(0, 0, 0, 0.15),
      0 2px 4px rgba(0, 0, 0, 0.1);
  }

  /* Notebook rules */
  .rules-overlay {
    position: absolute;
    inset: 8px;
    background-image:
      linear-gradient(var(--color-margin-red-soft) 0px, transparent 1px),
      repeating-linear-gradient(
        to bottom,
        transparent 0px,
        transparent 11px,
        var(--color-rule-blue-soft) 11px,
        var(--color-rule-blue-soft) 12px
      );
    background-size: 18px 100%, 100% 12px;
    background-position: left top;
    background-repeat: no-repeat, repeat;
    opacity: 0.6;
    pointer-events: none;
  }

  .scrap-text {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    font-family: var(--font-family-serif);
    font-size: 0.75rem;
    color: var(--color-ink-soft);
    text-align: center;
    line-height: 1.3;
    max-width: 90%;
    overflow: hidden;
    text-overflow: ellipsis;
    pointer-events: none;
  }

  /* Tape decoration */
  .decoration-tape {
    position: absolute;
    top: -6px;
    left: 50%;
    transform: translateX(-50%) rotate(-3deg);
    width: 40px;
    height: 14px;
    background: linear-gradient(
      135deg,
      rgba(255, 255, 255, 0.6) 0%,
      rgba(240, 238, 230, 0.8) 50%,
      rgba(255, 255, 255, 0.5) 100%
    );
    border: 1px solid rgba(0, 0, 0, 0.04);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
    z-index: 10;
  }

  /* Paperclip decoration */
  .decoration-paperclip {
    position: absolute;
    top: -8px;
    right: 8px;
    width: 16px;
    height: 32px;
    z-index: 10;
  }

  /* Crease decoration */
  .decoration-crease {
    position: absolute;
    top: 20%;
    left: 10%;
    right: 60%;
    height: 2px;
    background: linear-gradient(
      90deg,
      transparent 0%,
      rgba(0, 0, 0, 0.05) 30%,
      rgba(0, 0, 0, 0.08) 50%,
      rgba(0, 0, 0, 0.05) 70%,
      transparent 100%
    );
    transform: rotate(-8deg);
    pointer-events: none;
  }

  /* Selected/focus state */
  .paper-scrap:hover .scrap-inner,
  .paper-scrap:focus .scrap-inner {
    box-shadow: 
      1px 2px 6px rgba(0, 0, 0, 0.1),
      0 0 0 1px var(--color-accent-lavender);
  }
</style>
