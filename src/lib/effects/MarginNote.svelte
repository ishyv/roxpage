<script lang="ts">
  import { onMount } from "svelte";
  import { prefersReducedMotion } from "$lib/utils/defer";

  type Position = "top-left" | "top-right" | "bottom-left" | "bottom-right";

  interface Props {
    text?: string;
    position?: Position;
    delay?: number;
    class?: string;
  }

  let {
    text = "(brb drawing)",
    position = "bottom-right",
    delay = 0,
    class: className = "",
  }: Props = $props();

  let isRevealed = $state(false);
  let reducedMotion = $state(false);
  let noteEl: HTMLSpanElement;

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

    if (noteEl) {
      observer.observe(noteEl);
    }

    return () => observer.disconnect();
  });
</script>

<span
  bind:this={noteEl}
  class="margin-note pos-{position} {className}"
  class:revealed={isRevealed}
  class:no-motion={reducedMotion}
  aria-hidden="true"
>
  {text}
</span>

<style>
  .margin-note {
    position: absolute;
    font-family: var(--font-family-serif);
    font-size: 0.6rem;
    font-style: italic;
    color: var(--color-ink-muted);
    opacity: 0;
    transform: translateY(4px);
    transition:
      opacity 0.4s ease,
      transform 0.4s ease;
    pointer-events: none;
    white-space: nowrap;
    z-index: 5;
  }

  .margin-note.revealed {
    opacity: 0.5;
    transform: translateY(0);
  }

  .margin-note.no-motion {
    opacity: 0.5;
    transform: translateY(0);
    transition: none;
  }

  /* Positions */
  .pos-top-left {
    top: 0.5rem;
    left: 0.5rem;
  }

  .pos-top-right {
    top: 0.5rem;
    right: 0.5rem;
  }

  .pos-bottom-left {
    bottom: 0.5rem;
    left: 0.5rem;
  }

  .pos-bottom-right {
    bottom: 0.5rem;
    right: 0.5rem;
  }

  @media (prefers-reduced-motion: reduce) {
    .margin-note {
      opacity: 0.5 !important;
      transform: translateY(0) !important;
      transition: none !important;
    }
  }

  /* Mobile adjustments */
  @media (max-width: 640px) {
    .margin-note {
      font-size: 0.55rem;
    }

    .pos-top-left,
    .pos-bottom-left {
      left: 0.375rem;
    }

    .pos-top-right,
    .pos-bottom-right {
      right: 0.375rem;
    }

    .pos-top-left,
    .pos-top-right {
      top: 0.375rem;
    }

    .pos-bottom-left,
    .pos-bottom-right {
      bottom: 0.375rem;
    }
  }
</style>
