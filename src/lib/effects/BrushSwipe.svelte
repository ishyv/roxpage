<script lang="ts">
  import { onMount } from "svelte";
  import { EFFECTS_CONFIG } from "./constants";
  import { prefersReducedMotion } from "$lib/utils/defer";

  interface Props {
    color?: string;
    delay?: number;
    trigger?: "reveal" | "hover";
    class?: string;
  }

  let {
    color = EFFECTS_CONFIG.brushSwipe.colors.coral,
    delay = 0,
    trigger = "reveal",
    class: className = "",
  }: Props = $props();

  const config = EFFECTS_CONFIG.brushSwipe;
  
  let containerEl: HTMLDivElement;
  let isAnimated = $state(false);
  let reducedMotion = $state(false);

  function animate() {
    if (reducedMotion || isAnimated) return;
    isAnimated = true;
  }

  onMount(() => {
    reducedMotion = prefersReducedMotion();
    
    if (trigger === "reveal") {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            setTimeout(animate, delay);
            observer.disconnect();
          }
        },
        { threshold: 0.1 }
      );
      
      const target = containerEl?.parentElement;
      if (target) {
        observer.observe(target);
      }
      
      return () => observer.disconnect();
    }
  });

  function handleMouseEnter() {
    if (trigger === "hover") {
      animate();
    }
  }
</script>

<div
  bind:this={containerEl}
  class="brush-swipe {className}"
  class:animated={isAnimated}
  class:static={reducedMotion}
  style="--swipe-color: {color}; --swipe-opacity: {config.opacity}; --swipe-duration: {config.duration}ms"
  aria-hidden="true"
  onmouseenter={handleMouseEnter}
>
  <svg viewBox="0 0 120 24" preserveAspectRatio="none" class="swipe-svg">
    <path
      d="M0 12 Q20 4 40 14 T80 10 T120 12"
      fill="none"
      stroke={color}
      stroke-width="22"
      stroke-linecap="round"
      opacity={config.opacity}
    />
  </svg>
</div>

<style>
  .brush-swipe {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: -1;
    overflow: hidden;
  }

  .swipe-svg {
    position: absolute;
    top: 50%;
    left: -10%;
    width: 120%;
    height: 250%;
    transform: translateY(-50%);
    clip-path: inset(0 100% 0 0);
  }

  .brush-swipe.animated .swipe-svg {
    clip-path: inset(0 0 0 0);
    transition: clip-path var(--swipe-duration) cubic-bezier(0.4, 0, 0.2, 1);
  }

  .brush-swipe.static .swipe-svg {
    clip-path: inset(0 0 0 0);
  }

  @media (prefers-reduced-motion: reduce) {
    .swipe-svg {
      clip-path: inset(0 0 0 0) !important;
      transition: none !important;
    }
  }
</style>
