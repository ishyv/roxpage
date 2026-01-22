<script lang="ts">
  import CornerFlourish from "./assets/CornerFlourish.svelte";
  import type { Snippet } from "svelte";

  interface Props {
    children: Snippet;
    class?: string;
  }

  let { children, class: className = "" }: Props = $props();

  /* Scroll-Responsive Page Depth Shadows */
  import { onMount } from "svelte";
  import { ATMOSPHERE_CONFIG } from "./atmosphere-constants";
  import MarginNotes from "./assets/MarginNotes.svelte";

  let bookSpreadEl: HTMLElement;

  onMount(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion || !ATMOSPHERE_CONFIG.ENABLE_PAGE_SHADOW) return;

    const handleScroll = () => {
      if (!bookSpreadEl) return;
      const scrollY = window.scrollY;
      // Oscillate shadow slightly based on scroll to simulate depth/breathing
      const offset = Math.sin(scrollY * 0.002) * 10;
      const intensity =
        0.03 +
        Math.abs(Math.sin(scrollY * 0.001)) *
          ATMOSPHERE_CONFIG.PAGE_SHADOW_INTENSITY;

      bookSpreadEl.style.setProperty(
        "--inner-shadow",
        `inset 0 ${offset}px 60px rgba(74, 64, 104, ${intensity})`,
      );
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  });
</script>

<div class="book-spread {className}" bind:this={bookSpreadEl}>
  <!-- Page corners -->
  <div class="corner corner-tl">
    <CornerFlourish position="top-left" />
  </div>
  <div class="corner corner-tr">
    <CornerFlourish position="top-right" />
  </div>
  <div class="corner corner-bl">
    <CornerFlourish position="bottom-left" />
  </div>
  <div class="corner corner-br">
    <CornerFlourish position="bottom-right" />
  </div>

  <!-- Book spine shadow (center) -->
  <div class="book-spine"></div>
  <div class="book-spread-inner-stack"></div>

  <!-- Margin Notes Layer -->
  <MarginNotes />

  <!-- Content -->
  <div class="book-content">
    {@render children()}
  </div>
</div>

<style>
  .book-spread {
    position: relative;
    background: var(--color-paper);
    border-radius: 4px;
    box-shadow: var(--shadow-book-spread);
    margin: 0 auto;
    padding: 2rem 1rem;
    width: 100%;
    max-width: 1400px;
    min-height: 100svh;
    box-sizing: border-box;
  }

  /* Fallback for older Safari versions that don't support svh */
  @supports not (min-height: 100svh) {
    .book-spread {
      min-height: 100vh;
    }
  }

  @media (max-width: 768px) {
    .book-spread {
      background: var(--color-paper-glass);
      /* backdrop-filter: blur(8px); */
      /* -webkit-backdrop-filter: blur(8px); */
    }
  }

  /* Page edge effect */
  .book-spread::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 4px;
    border: 1px solid var(--color-border);
    border-top-color: white;
    border-left-color: white;
    box-shadow: var(--inner-shadow, inset 0 0 60px rgba(74, 64, 104, 0.03));
    pointer-events: none;
    z-index: 5;
  }

  /* Paper Stacking Effect (Underlying pages) */
  @media (min-width: 1024px) {
    .book-spread::after {
      content: "";
      position: absolute;
      top: 4px;
      left: 4px;
      right: -4px;
      bottom: -4px;
      background: var(--color-paper-edge);
      border: 1px solid var(--color-border);
      border-radius: 4px;
      z-index: -1;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .book-spread-inner-stack {
      position: absolute;
      top: 8px;
      left: 8px;
      right: -8px;
      bottom: -8px;
      background: var(--color-paper-dark);
      border: 1px solid var(--color-border);
      border-radius: 4px;
      z-index: -2;
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.05);
    }
  }

  .book-spine {
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 60px;
    height: 100%;
    background: linear-gradient(
      90deg,
      transparent 0%,
      rgba(93, 64, 55, 0.01) 30%,
      rgba(93, 64, 55, 0.04) 50%,
      rgba(93, 64, 55, 0.02) 70%,
      transparent 100%
    );
    pointer-events: none;
    z-index: 2;
    display: none;
  }

  @media (min-width: 1024px) {
    .book-spread {
      padding: 4rem 5rem;
    }

    .book-spine {
      display: block;
    }
  }

  .corner {
    position: absolute;
    opacity: 0.6;
    z-index: 2;
  }

  .corner-tl {
    top: 1rem;
    left: 1rem;
  }
  .corner-tr {
    top: 1rem;
    right: 1rem;
  }
  .corner-bl {
    bottom: 1rem;
    left: 1rem;
  }
  .corner-br {
    bottom: 1rem;
    right: 1rem;
  }

  .book-content {
    position: relative;
    z-index: 1;
  }
</style>
