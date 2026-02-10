<script lang="ts">
  /**
   * LightSweep – A decorative light ray overlay effect
   * 
   * Creates a subtle diagonal light beam that sweeps across the viewport,
   * using backdrop-filter to dynamically affect the saturation/temperature
   * of content beneath it – like natural light passing over paper.
   * 
   * - Pure visual effect (aria-hidden, pointer-events: none)
   * - Respects prefers-reduced-motion
   * - Graceful fallback when backdrop-filter unsupported
   * - GPU-accelerated transform animations
   */
  import { onMount } from 'svelte';

  interface Props {
    /** Enable/disable the effect */
    enabled?: boolean;
    /** Intensity preset: soft (subtle), medium (noticeable), strong (dramatic) */
    intensity?: 'soft' | 'medium' | 'strong';
    /** Angle of the light ray in degrees (0 = horizontal, 45 = diagonal) */
    angle?: number;
    /** Duration of one sweep cycle in milliseconds */
    durationMs?: number;
    /** Warmth preset: cool (studio light) or warm (desk lamp) */
    warmth?: 'cool' | 'warm' | 'neutral';
    /** CSS class for custom styling */
    class?: string;
  }

  let {
    enabled = true,
    intensity = 'medium',
    angle = 25,
    durationMs = 12000,
    warmth = 'warm',
    class: className = ''
  }: Props = $props();

  // State
  let prefersReducedMotion = $state(false);
  let supportsBackdropFilter = $state(true);
  let isMobile = $state(false);
  let containerEl = $state<HTMLElement>();

  // Intensity presets for backdrop-filter values
  const INTENSITY_PRESETS = {
    soft: {
      saturate: 1.12,
      brightness: 1.02,
      hueRotate: 4,
      sepia: 0.04
    },
    medium: {
      saturate: 1.22,
      brightness: 1.04,
      hueRotate: 6,
      sepia: 0.08
    },
    strong: {
      saturate: 1.35,
      brightness: 1.06,
      hueRotate: 10,
      sepia: 0.12
    }
  };

  // Warmth adjustments (applied on top of intensity)
  const WARMTH_ADJUSTMENTS = {
    cool: { hueShift: -8, sepiaBoost: 0 },
    warm: { hueShift: 6, sepiaBoost: 0.06 },
    neutral: { hueShift: 0, sepiaBoost: 0 }
  };

  // Derived values
  const intensityConfig = $derived(INTENSITY_PRESETS[intensity]);
  const warmthConfig = $derived(WARMTH_ADJUSTMENTS[warmth]);
  
  // Build the backdrop-filter string
  const backdropFilterValue = $derived.by(() => {
    const { saturate, brightness, sepia } = intensityConfig;
    const hue = intensityConfig.hueRotate + warmthConfig.hueShift;
    const finalSepia = sepia + warmthConfig.sepiaBoost;
    
    return `saturate(${saturate}) brightness(${brightness}) hue-rotate(${hue}deg) sepia(${finalSepia})`;
  });

  // Computed effective state
  const isActive = $derived(
    enabled && 
    !prefersReducedMotion && 
    supportsBackdropFilter &&
    !isMobile  // Disable on mobile to prevent scroll flicker
  );

  // Adjust duration for mobile performance
  const effectiveDuration = $derived(isMobile ? durationMs * 1.5 : durationMs);

  onMount(() => {
    // Check reduced motion preference
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    prefersReducedMotion = motionQuery.matches;
    
    const handleMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
    };
    motionQuery.addEventListener('change', handleMotionChange);

    // Check backdrop-filter support
    supportsBackdropFilter = CSS.supports('backdrop-filter', 'blur(1px)') ||
                             CSS.supports('-webkit-backdrop-filter', 'blur(1px)');

    // Check if mobile
    const checkMobile = () => {
      isMobile = window.innerWidth < 768;
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => {
      motionQuery.removeEventListener('change', handleMotionChange);
      window.removeEventListener('resize', checkMobile);
    };
  });
</script>

{#if isActive}
  <div
    bind:this={containerEl}
    class="light-sweep-container {className}"
    class:mobile={isMobile}
    aria-hidden="true"
    style="
      --sweep-angle: {angle}deg;
      --sweep-duration: {effectiveDuration}ms;
      --backdrop-effect: {backdropFilterValue};
    "
  >
    <div class="light-ray"></div>
  </div>
{/if}

<style>
  .light-sweep-container {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 20;
    overflow: hidden;
    /* Prevent any interaction */
    user-select: none;
    -webkit-user-select: none;
  }

  .light-ray {
    position: absolute;
    /* Oversize to prevent clipping during rotation */
    width: 200vmax;
    height: 200vmax;
    /* Center the oversized element */
    top: 50%;
    left: 50%;
    transform-origin: center center;
    
    /* Apply the rotation angle */
    transform: translate(-50%, -50%) rotate(var(--sweep-angle));
    
    /* GPU acceleration */
    will-change: transform;
    
    /* Backdrop filter effect */
    backdrop-filter: var(--backdrop-effect);
    -webkit-backdrop-filter: var(--backdrop-effect);
    
    /* Mask: narrow band with feathered edges */
    mask-image: linear-gradient(
      to right,
      transparent 0%,
      transparent 42%,
      rgba(0, 0, 0, 0.3) 45%,
      rgba(0, 0, 0, 0.7) 48%,
      rgba(0, 0, 0, 1) 49.5%,
      rgba(0, 0, 0, 1) 50.5%,
      rgba(0, 0, 0, 0.7) 52%,
      rgba(0, 0, 0, 0.3) 55%,
      transparent 58%,
      transparent 100%
    );
    -webkit-mask-image: linear-gradient(
      to right,
      transparent 0%,
      transparent 42%,
      rgba(0, 0, 0, 0.3) 45%,
      rgba(0, 0, 0, 0.7) 48%,
      rgba(0, 0, 0, 1) 49.5%,
      rgba(0, 0, 0, 1) 50.5%,
      rgba(0, 0, 0, 0.7) 52%,
      rgba(0, 0, 0, 0.3) 55%,
      transparent 58%,
      transparent 100%
    );
    
    /* Animation: sweep across the viewport */
    animation: light-sweep var(--sweep-duration) ease-in-out infinite;
  }

  @keyframes light-sweep {
    0% {
      transform: translate(-50%, -50%) rotate(var(--sweep-angle)) translateX(-60%);
    }
    50% {
      transform: translate(-50%, -50%) rotate(var(--sweep-angle)) translateX(60%);
    }
    100% {
      transform: translate(-50%, -50%) rotate(var(--sweep-angle)) translateX(-60%);
    }
  }

  /* Mobile: reduce intensity and slow animation for performance */
  .light-sweep-container.mobile .light-ray {
    /* Slightly narrower mask on mobile */
    mask-image: linear-gradient(
      to right,
      transparent 0%,
      transparent 44%,
      rgba(0, 0, 0, 0.4) 47%,
      rgba(0, 0, 0, 0.8) 49%,
      rgba(0, 0, 0, 1) 50%,
      rgba(0, 0, 0, 0.8) 51%,
      rgba(0, 0, 0, 0.4) 53%,
      transparent 56%,
      transparent 100%
    );
    -webkit-mask-image: linear-gradient(
      to right,
      transparent 0%,
      transparent 44%,
      rgba(0, 0, 0, 0.4) 47%,
      rgba(0, 0, 0, 0.8) 49%,
      rgba(0, 0, 0, 1) 50%,
      rgba(0, 0, 0, 0.8) 51%,
      rgba(0, 0, 0, 0.4) 53%,
      transparent 56%,
      transparent 100%
    );
  }

  /* Fallback for browsers without backdrop-filter support */
  @supports not (backdrop-filter: blur(1px)) {
    .light-ray {
      /* Graceful degradation: subtle gradient overlay */
      background: linear-gradient(
        to right,
        transparent 42%,
        rgba(255, 250, 240, 0.03) 48%,
        rgba(255, 250, 240, 0.06) 50%,
        rgba(255, 250, 240, 0.03) 52%,
        transparent 58%
      );
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
    }
  }

  /* Reduced motion: disable entirely (handled by isActive, but double-safe) */
  @media (prefers-reduced-motion: reduce) {
    .light-sweep-container {
      display: none;
    }
  }
</style>
