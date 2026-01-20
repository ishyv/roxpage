<script lang="ts">
  import { onMount } from "svelte";
  import gsap from "gsap";
  import { ATMOSPHERE_CONFIG } from "../atmosphere-constants";

  let blob1: SVGPathElement;
  let blob2: SVGPathElement;

  onMount(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion || !ATMOSPHERE_CONFIG.ENABLE_INK_WASH) return;

    // Breathing animation for blob 1
    gsap.to(blob1, {
      scale: 1.1,
      opacity: ATMOSPHERE_CONFIG.INK_WASH_OPACITY_MAX,
      duration: ATMOSPHERE_CONFIG.INK_WASH_DURATION,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
      transformOrigin: "center center",
    });

    // Breathing animation for blob 2 (offset)
    gsap.to(blob2, {
      scale: 1.15,
      opacity: ATMOSPHERE_CONFIG.INK_WASH_OPACITY_MAX * 0.8,
      duration: ATMOSPHERE_CONFIG.INK_WASH_DURATION * 1.2,
      delay: ATMOSPHERE_CONFIG.INK_WASH_DURATION * 0.5,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
      transformOrigin: "center center",
    });
  });
</script>

<div class="ink-wash-container" aria-hidden="true">
  <svg
    viewBox="0 0 1000 1000"
    preserveAspectRatio="xMidYMid slice"
    class="ink-wash-svg"
  >
    <defs>
      <radialGradient
        id="ink-gradient-1"
        cx="50%"
        cy="50%"
        r="50%"
        fx="50%"
        fy="50%"
      >
        <stop
          offset="0%"
          stop-color="var(--color-ink-blue)"
          stop-opacity={ATMOSPHERE_CONFIG.INK_WASH_OPACITY_MAX}
        />
        <stop offset="100%" stop-color="var(--color-ink-blue)" stop-opacity="0"
        />
      </radialGradient>
      <radialGradient
        id="ink-gradient-2"
        cx="50%"
        cy="50%"
        r="50%"
        fx="50%"
        fy="50%"
      >
        <stop
          offset="0%"
          stop-color="var(--color-leather)"
          stop-opacity={ATMOSPHERE_CONFIG.INK_WASH_OPACITY_MAX}
        />
        <stop offset="100%" stop-color="var(--color-leather)" stop-opacity="0"
        />
      </radialGradient>
      <filter id="blur-wash">
        <feGaussianBlur stdDeviation="40" />
      </filter>
    </defs>

    <!-- Organic Blob 1 -->
    <path
      bind:this={blob1}
      d="M450,200 Q700,100 800,400 T600,800 Q300,900 200,600 T450,200 Z"
      fill="url(#ink-gradient-1)"
      filter="url(#blur-wash)"
      style="opacity: {ATMOSPHERE_CONFIG.INK_WASH_OPACITY_MIN}"
    />

    <!-- Organic Blob 2 -->
    <path
      bind:this={blob2}
      d="M200,300 Q400,100 700,300 T800,700 Q500,900 300,700 T200,300 Z"
      fill="url(#ink-gradient-2)"
      filter="url(#blur-wash)"
      style="opacity: {ATMOSPHERE_CONFIG.INK_WASH_OPACITY_MIN}"
      transform="translate(100, 100)"
    />
  </svg>
</div>

<style>
  .ink-wash-container {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: -1;
    overflow: hidden;
    mask-image: radial-gradient(
      circle at center,
      black 40%,
      transparent 100%
    ); /* Fade edges */
  }

  .ink-wash-svg {
    width: 100%;
    height: 100%;
    opacity: 0.8;
  }
</style>
