<script lang="ts">
  import { onMount } from "svelte";
  import seedrandom from "seedrandom";
  import { ATMOSPHERE_CONFIG } from "../atmosphere-constants";
  import { ORNAMENT_MOTIFS, type OrnamentKey } from "./ornament-icons";

  interface Props {
    motif?: OrnamentKey;
    variant?: "outline" | "stamp";
    position?: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "center-left" | "center-right";
    offsetY?: string;
    offsetX?: string;
    scale?: number;
    rotation?: number;
    opacity?: number;
    id?: string;
  }

  let {
    motif = "fleuron",
    variant = "outline",
    position = "top-left",
    offsetY = "10%",
    offsetX = "5%",
    scale = 1,
    rotation = 0,
    opacity = ATMOSPHERE_CONFIG.ORNAMENT_OPACITY_DEFAULT,
    id = "ornament"
  }: Props = $props();

  let ornamentEl = $state<HTMLElement>();
  let hasRevealed = $state(false);
  let prefersReducedMotion = $state(false);

  // Deterministic breathing duration (prop is stable after mount)
  // svelte-ignore state_referenced_locally
  const rng = seedrandom(id);
  const breathDuration = rng() * 10 + ATMOSPHERE_CONFIG.ORNAMENT_BREATH_DURATION;
  const driftAmp = (rng() * 0.5 + 0.5) * ATMOSPHERE_CONFIG.ORNAMENT_DRIFT_AMPLITUDE;

  onMount(() => {
    prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          hasRevealed = true;
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    if (ornamentEl) observer.observe(ornamentEl);
    return () => observer.disconnect();
  });
</script>

{#if ATMOSPHERE_CONFIG.ENABLE_ORNAMENT_STAMPS}
<div
  bind:this={ornamentEl}
  class="ornament-stamp position-{position} variant-{variant}"
  class:revealed={hasRevealed}
  class:no-motion={prefersReducedMotion}
  style="
    --offset-y: {offsetY};
    --offset-x: {offsetX};
    --base-scale: {scale};
    --base-rot: {rotation}deg;
    --target-opacity: {opacity};
    --breath-dur: {breathDuration}s;
    --drift: {driftAmp}px;
  "
  aria-hidden="true"
>
  <svg viewBox="0 0 24 24" width="100%" height="100%">
    {@html ORNAMENT_MOTIFS[motif]}
  </svg>
</div>
{/if}

<style>
  .ornament-stamp {
    position: absolute;
    width: clamp(60px, 15vw, 120px);
    height: clamp(60px, 15vw, 120px);
    pointer-events: none;
    z-index: 0;
    opacity: 0;
    transform: scale(calc(var(--base-scale) * 0.95)) rotate(var(--base-rot));
    transition: 
      opacity 1.2s var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1)),
      transform 1.2s var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1));
    color: var(--color-ink-blue);
  }

  .ornament-stamp.revealed {
    opacity: var(--target-opacity);
    transform: scale(var(--base-scale)) rotate(var(--base-rot));
  }

  .variant-stamp {
    color: var(--color-leather);
    filter: drop-shadow(0 1px 1px rgba(0,0,0,0.02));
  }

  /* Positions */
  .position-top-left { top: var(--offset-y); left: var(--offset-x); }
  .position-top-right { top: var(--offset-y); right: var(--offset-x); }
  .position-bottom-left { bottom: var(--offset-y); left: var(--offset-x); }
  .position-bottom-right { bottom: var(--offset-y); right: var(--offset-x); }
  .position-center-left { top: 50%; left: var(--offset-x); transform: translateY(-50%) scale(var(--base-scale)) rotate(var(--base-rot)); }
  .position-center-right { top: 50%; right: var(--offset-x); transform: translateY(-50%) scale(var(--base-scale)) rotate(var(--base-rot)); }

  /* Idle Animations */
  @media (prefers-reduced-motion: no-preference) {
    .ornament-stamp.revealed:not(.no-motion) {
      animation: ornament-breathe var(--breath-dur) ease-in-out infinite;
    }
  }

  @keyframes ornament-breathe {
    0%, 100% {
      opacity: var(--target-opacity);
      transform: translateY(0) scale(var(--base-scale)) rotate(var(--base-rot));
    }
    50% {
      opacity: calc(var(--target-opacity) + 0.02);
      transform: translateY(var(--drift)) scale(calc(var(--base-scale) * 1.01)) rotate(calc(var(--base-rot) + 0.5deg));
    }
  }

  .no-motion {
    animation: none !important;
  }
</style>
