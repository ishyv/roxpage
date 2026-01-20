<script lang="ts">
  import { onMount } from "svelte";
  import seedrandom from "seedrandom";
  import { ATMOSPHERE_CONFIG } from "../atmosphere-constants";
  import { EPHEMERA_MOTIFS, type MotifKey } from "./ephemera-icons";

  interface EphemeraInstance {
    id: number;
    motif: MotifKey;
    variant: "outline" | "cutout";
    x: number;
    y: number;
    size: number;
    opacity: number;
    duration: number;
    delay: number;
    wobble: number;
    blur: number;
    driftY: number;
  }

  let instances = $state<EphemeraInstance[]>([]);
  let prefersReducedMotion = $state(false);

  function initEphemera() {
    const rng = seedrandom("rox-ephemera-v1");
    const newInstances: EphemeraInstance[] = [];
    const keys = Object.keys(EPHEMERA_MOTIFS) as MotifKey[];

    for (let i = 0; i < ATMOSPHERE_CONFIG.EPHEMERA_COUNT; i++) {
      // Logic for placement: biased towards margins (0-25% or 75-100%)
      const side = rng() > 0.5 ? "left" : "right";
      const xBase = side === "left" ? rng() * 25 : 75 + rng() * 25;
      
      newInstances.push({
        id: i,
        motif: keys[Math.floor(rng() * keys.length)],
        variant: rng() > 0.7 ? "cutout" : "outline",
        x: xBase,
        y: rng() * 100,
        size: rng() * (ATMOSPHERE_CONFIG.EPHEMERA_SIZE_MAX - ATMOSPHERE_CONFIG.EPHEMERA_SIZE_MIN) + ATMOSPHERE_CONFIG.EPHEMERA_SIZE_MIN,
        opacity: rng() * (ATMOSPHERE_CONFIG.EPHEMERA_OPACITY_MAX - ATMOSPHERE_CONFIG.EPHEMERA_OPACITY_MIN) + ATMOSPHERE_CONFIG.EPHEMERA_OPACITY_MIN,
        duration: rng() * (ATMOSPHERE_CONFIG.EPHEMERA_DRIFT_SPEED_MAX - ATMOSPHERE_CONFIG.EPHEMERA_DRIFT_SPEED_MIN) + ATMOSPHERE_CONFIG.EPHEMERA_DRIFT_SPEED_MIN,
        delay: rng() * -60, // Start mid-animation
        wobble: rng() * ATMOSPHERE_CONFIG.EPHEMERA_WOBBLE_MAX,
        blur: rng() * ATMOSPHERE_CONFIG.EPHEMERA_BLUR_MAX,
        driftY: rng() > 0.5 ? 50 : -50, // Drift up or down
      });
    }
    instances = newInstances;
  }

  onMount(() => {
    prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    initEphemera();
  });
</script>

<div class="ephemera-layer" aria-hidden="true">
  {#each instances as item (item.id)}
    <div
      class="ephemera-item variant-{item.variant}"
      class:no-motion={prefersReducedMotion}
      style="
        left: {item.x}%;
        top: {item.y}%;
        width: {item.size}px;
        height: {item.size}px;
        opacity: {item.opacity};
        filter: blur({item.blur}px);
        --drift-y: {item.driftY}px;
        --dur: {item.duration}s;
        --delay: {item.delay}s;
        --wobble: {item.wobble}deg;
      "
    >
      <svg viewBox="0 0 24 24" width="100%" height="100%">
        {@html EPHEMERA_MOTIFS[item.motif]}
      </svg>
    </div>
  {/each}
</div>

<style>
  .ephemera-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 1;
    overflow: hidden;
    /* Soft fade at top and bottom */
    mask-image: linear-gradient(to bottom, transparent, black 15%, black 85%, transparent);
    -webkit-mask-image: linear-gradient(to bottom, transparent, black 15%, black 85%, transparent);
  }

  .ephemera-item {
    position: absolute;
    color: var(--color-ink-blue);
    will-change: transform;
  }

  .variant-cutout {
    color: var(--color-leather);
    filter: drop-shadow(0 1px 1px rgba(0,0,0,0.05));
  }

  @media (prefers-reduced-motion: no-preference) {
    .ephemera-item:not(.no-motion) {
      animation: ephemera-float var(--dur) linear infinite;
      animation-delay: var(--delay);
    }
  }

  @keyframes ephemera-float {
    0% {
      transform: translateY(0) rotate(0deg);
    }
    25% {
      transform: translateY(calc(var(--drift-y) * 0.25)) rotate(var(--wobble));
    }
    50% {
      transform: translateY(calc(var(--drift-y) * 0.5)) rotate(0deg);
    }
    75% {
      transform: translateY(calc(var(--drift-y) * 0.75)) rotate(calc(var(--wobble) * -1));
    }
    100% {
      transform: translateY(var(--drift-y)) rotate(0deg);
    }
  }

  .no-motion {
    animation: none !important;
  }
</style>
