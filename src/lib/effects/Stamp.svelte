<script lang="ts">
  import { onMount } from "svelte";
  import { prefersReducedMotion } from "$lib/utils/defer";

  interface Props {
    text?: string;
    color?: string;
    rotation?: number;
    delay?: number;
    class?: string;
  }

  let {
    text = "WIP",
    color = "var(--color-accent-coral)",
    rotation = -5,
    delay = 0,
    class: className = "",
  }: Props = $props();

  let isRevealed = $state(false);
  let reducedMotion = $state(false);
  let stampEl: HTMLDivElement;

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

    if (stampEl) {
      observer.observe(stampEl);
    }

    return () => observer.disconnect();
  });
</script>

<div
  bind:this={stampEl}
  class="stamp {className}"
  class:revealed={isRevealed}
  class:no-motion={reducedMotion}
  style="--stamp-color: {color}; --stamp-rotation: {rotation}deg"
  aria-hidden="true"
>
  <span class="stamp-text">{text}</span>
</div>

<style>
  .stamp {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0.25rem 0.5rem;
    font-family: var(--font-family-sans);
    font-size: 0.6rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--stamp-color);
    border: 1.5px solid var(--stamp-color);
    border-radius: 2px;
    transform: rotate(var(--stamp-rotation)) scale(0.7);
    opacity: 0;
    transition:
      transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
      opacity 0.25s ease;
    pointer-events: none;
  }

  .stamp.revealed {
    transform: rotate(var(--stamp-rotation)) scale(1);
    opacity: 0.75;
  }

  .stamp.no-motion {
    transform: rotate(var(--stamp-rotation)) scale(1);
    opacity: 0.75;
    transition: none;
  }

  .stamp-text {
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .stamp {
      transform: rotate(var(--stamp-rotation)) scale(1) !important;
      opacity: 0.75 !important;
      transition: none !important;
    }
  }
</style>
