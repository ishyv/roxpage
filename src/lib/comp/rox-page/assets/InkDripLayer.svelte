<script lang="ts">
  import { onMount } from "svelte";
  import seedrandom from "seedrandom";
  import { ATMOSPHERE_CONFIG } from "../atmosphere-constants";

  interface DripInstance {
    id: number;
    variant: number;
    x: number;
    y: number;
    scale: number;
    opacity: number;
    duration: number;
    delay: number;
    distance: number;
  }

  let instances = $state<DripInstance[]>([]);
  let prefersReducedMotion = $state(false);

  // SVG variants for drips - redesigned for more "liquid" organic feel
  const dripVariants = [
    // Variant 0: Long tapered drip
    `<path d="M6 0 L6 18 C6 20 4.5 22 6 22 C7.5 22 6 20 6 18 Z" fill="currentColor"/>
     <path d="M5.5 0 L6.5 0 L6.2 12 L5.8 12 Z" fill="currentColor" opacity="0.6"/>`,
    // Variant 1: Classic teardrop with stretching trail
    `<path d="M6 4 C6 4 2 8 2 12 C2 14.2 3.8 16 6 16 C8.2 16 10 14.2 10 12 C10 8 6 4 6 4 Z" fill="currentColor"/>
     <path d="M5.8 0 L6.2 0 L6.1 6 L5.9 6 Z" fill="currentColor" opacity="0.4"/>`,
    // Variant 2: Beaded/Dripping trail
    `<path d="M6 14 A2 2 0 1 0 6 18 A2 2 0 1 0 6 14 Z M6 6 A1.5 1.5 0 1 0 6 9 A1.5 1.5 0 1 0 6 6 Z" fill="currentColor"/>
     <rect x="5.8" y="0" width="0.4" height="20" fill="currentColor" opacity="0.3"/>`
  ];

  function initDrips() {
    const rng = seedrandom("rox-ink-drips-v1");
    const newInstances: DripInstance[] = [];

    for (let i = 0; i < ATMOSPHERE_CONFIG.INK_DRIP_COUNT; i++) {
      // Biased to margins or gutter (0-15%, 45-55%, 85-100%)
      const randX = rng();
      let x = 0;
      if (randX < 0.33) {
        x = rng() * 15; // Left margin
      } else if (randX < 0.66) {
        x = 45 + rng() * 10; // Gutter area
      } else {
        x = 85 + rng() * 15; // Right margin
      }

      newInstances.push({
        id: i,
        variant: Math.floor(rng() * dripVariants.length),
        x: x,
        y: rng() * 80, // Start somewhere in the top 80%
        scale: 0.8 + rng() * 0.4,
        opacity: rng() * (ATMOSPHERE_CONFIG.INK_DRIP_OPACITY_MAX - ATMOSPHERE_CONFIG.INK_DRIP_OPACITY_MIN) + ATMOSPHERE_CONFIG.INK_DRIP_OPACITY_MIN,
        duration: rng() * (ATMOSPHERE_CONFIG.INK_DRIP_DURATION_MAX - ATMOSPHERE_CONFIG.INK_DRIP_DURATION_MIN) + ATMOSPHERE_CONFIG.INK_DRIP_DURATION_MIN,
        delay: rng() * ATMOSPHERE_CONFIG.INK_DRIP_DELAY_MAX,
        distance: rng() * (ATMOSPHERE_CONFIG.INK_DRIP_DISTANCE_MAX - ATMOSPHERE_CONFIG.INK_DRIP_DISTANCE_MIN) + ATMOSPHERE_CONFIG.INK_DRIP_DISTANCE_MIN
      });
    }
    instances = newInstances;
  }

  onMount(() => {
    prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    initDrips();
  });
</script>

<div class="ink-drip-layer" aria-hidden="true">
  {#each instances as item (item.id)}
    <div
      class="ink-drip"
      class:no-motion={prefersReducedMotion}
      style="
        left: {item.x}%;
        top: {item.y}%;
        opacity: {item.opacity};
        --dist: {item.distance}px;
        --dur: {item.duration}s;
        --delay: {item.delay}s;
        --scale: {item.scale};
      "
    >
      <svg viewBox="0 0 12 24" width="12" height="24" preserveAspectRatio="xMidYMin meet">
        {@html dripVariants[item.variant]}
      </svg>
    </div>
  {/each}
</div>

<style>
  .ink-drip-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 1;
    overflow: hidden;
  }

  .ink-drip {
    position: absolute;
    color: var(--color-ink-blue);
    transform-origin: top center;
    transform: scale(var(--scale)) translateY(0);
    opacity: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    .ink-drip:not(.no-motion) {
      animation: drip-cycle var(--dur) ease-in-out infinite;
      animation-delay: var(--delay);
    }
  }

  @keyframes drip-cycle {
    0% {
      opacity: 0;
      transform: translateX(0) scale(var(--scale)) scaleY(1) translateY(-20px);
    }
    5% {
      opacity: 0;
    }
    15% {
      opacity: 1;
      transform: translateX(2px) scale(var(--scale)) scaleY(1.1) translateY(0);
    }
    50% {
      transform: translateX(-2px) scale(var(--scale)) scaleY(1.3) translateY(calc(var(--dist) * 0.5));
    }
    85% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform: translateX(0) scale(var(--scale)) scaleY(1.5) translateY(var(--dist));
    }
  }

  .no-motion {
    opacity: 0.4 !important; /* Faintly visible but static */
    animation: none !important;
  }
</style>
