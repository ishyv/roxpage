<script lang="ts">
  import { onMount } from "svelte";
  import { prefersReducedMotion } from "$lib/utils/defer";

  interface Props {
    swatches?: string[];
    size?: "sm" | "md";
    delay?: number;
    class?: string;
  }

  let {
    swatches = [
      "var(--color-accent-coral)",
      "var(--color-accent-lavender)",
      "var(--color-gold-foil)",
      "var(--color-ink-blue)",
      "var(--color-accent-pink)",
    ],
    size = "sm",
    delay = 0,
    class: className = "",
  }: Props = $props();

  let isRevealed = $state(false);
  let reducedMotion = $state(false);
  let containerEl: HTMLDivElement;

  onMount(() => {
    reducedMotion = prefersReducedMotion();

    if (reducedMotion) {
      isRevealed = true;
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setTimeout(() => {
            isRevealed = true;
          }, delay);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (containerEl) {
      observer.observe(containerEl);
    }

    return () => observer.disconnect();
  });
</script>

<div
  bind:this={containerEl}
  class="palette-strip size-{size} {className}"
  class:revealed={isRevealed}
  class:no-motion={reducedMotion}
  aria-hidden="true"
>
  {#each swatches as color, i}
    <span
      class="swatch"
      style="--swatch-color: {color}; --swatch-delay: {i * 60}ms"
    ></span>
  {/each}
</div>

<style>
  .palette-strip {
    display: flex;
    gap: 3px;
    pointer-events: none;
  }

  .swatch {
    width: var(--swatch-size, 10px);
    height: var(--swatch-size, 10px);
    background: var(--swatch-color);
    border-radius: 1px;
    opacity: 0;
    transform: scaleX(0);
    transform-origin: left center;
    transition:
      opacity 0.3s ease,
      transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    transition-delay: var(--swatch-delay, 0ms);
  }

  .size-sm .swatch {
    --swatch-size: 10px;
  }

  .size-md .swatch {
    --swatch-size: 14px;
  }

  .palette-strip.revealed .swatch {
    opacity: 0.85;
    transform: scaleX(1);
  }

  .palette-strip.no-motion .swatch {
    opacity: 0.85;
    transform: scaleX(1);
    transition: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .swatch {
      opacity: 0.85 !important;
      transform: scaleX(1) !important;
      transition: none !important;
    }
  }
</style>
