<script lang="ts">
  import { onMount } from "svelte";
  import gsap from "gsap";
  import { ATMOSPHERE_CONFIG } from "../atmosphere-constants";

  interface Props {
    class?: string;
  }

  let { class: className = "" }: Props = $props();
  let bookmarkEl: SVGSVGElement;

  onMount(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion) return;

    const swayDuration = ATMOSPHERE_CONFIG.BOOKMARK_SWAY_IDLE; // Using degrees as duration multiplier for simplicity or mapped value?
    // Actually the config has angles. Let's use a standard duration.

    // Idle animation: gentle float + subtle sway
    const tl = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: "sine.inOut" } });
    
    tl.to(bookmarkEl, {
      y: 5,
      rotation: ATMOSPHERE_CONFIG.BOOKMARK_SWAY_IDLE,
      duration: 3,
    });
  });
</script>

<svg
  bind:this={bookmarkEl}
  class="bookmark-svg {className}"
  viewBox="0 0 24 80"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
>
  <defs>
    <linearGradient id="bookmark-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#8B5A3C" />
      <stop offset="50%" style="stop-color:#6B4E3D" />
      <stop offset="100%" style="stop-color:#5A4030" />
    </linearGradient>
    <filter id="bookmark-shadow" x="-50%" y="-20%" width="200%" height="150%">
      <feDropShadow dx="2" dy="4" stdDeviation="3" flood-opacity="0.3" />
    </filter>
  </defs>

  <!-- Ribbon body -->
  <path
    d="M2 0 H22 V70 L12 60 L2 70 Z"
    fill="url(#bookmark-gradient)"
    filter="url(#bookmark-shadow)"
    class="bookmark-body"
  />

  <!-- Highlight edge -->
  <path d="M2 0 H6 V68 L2 70 Z" fill="rgba(255,255,255,0.15)" />

  <!-- Subtle pattern -->
  <path
    d="M8 15 H16 M8 25 H16 M8 35 H14"
    stroke="rgba(255,255,255,0.1)"
    stroke-width="1"
    stroke-linecap="round"
  />
</svg>

<style>
  .bookmark-svg {
    /* Filter is handled inside SVG now for better performance/control */
    transform-origin: top center;
    transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
    cursor: grab;
  }

  .bookmark-svg:hover {
    transform: translateY(4px) rotate(3deg) scale(1.02);
  }

  .bookmark-svg:active {
    cursor: grabbing;
    transform: translateY(6px) rotate(2deg) scale(0.98);
  }
</style>
