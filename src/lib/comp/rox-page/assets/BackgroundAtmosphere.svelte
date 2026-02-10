<script lang="ts">
  import { onMount } from "svelte";
  import gsap from "gsap";
  import { atmosphereRuntime } from "$lib/atmosphere/runtime.svelte";
  import {
    ATMOSPHERE_CONFIG,
    PARALLAX_QUOTES_LEFT,
    PARALLAX_QUOTES_RIGHT,
  } from "../atmosphere-constants";
  import InkWashLayer from "./InkWashLayer.svelte";
  import EphemeraLayer from "./EphemeraLayer.svelte";
  import InkDripLayer from "./InkDripLayer.svelte";

  let leftColumn = $state<HTMLElement>();
  let rightColumn = $state<HTMLElement>();
  let dustMotes = $state<any[]>([]);
  const runtimeConfig = $derived(atmosphereRuntime.config);

  // Initialize dust motes with random properties
  function initDust() {
    const motes = [];
    for (let i = 0; i < ATMOSPHERE_CONFIG.DUST_COUNT; i++) {
      motes.push({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size:
          Math.random() *
            (ATMOSPHERE_CONFIG.DUST_MAX_SIZE -
              ATMOSPHERE_CONFIG.DUST_MIN_SIZE) +
          ATMOSPHERE_CONFIG.DUST_MIN_SIZE,
        opacity:
          Math.random() *
            (ATMOSPHERE_CONFIG.DUST_MAX_OPACITY -
              ATMOSPHERE_CONFIG.DUST_MIN_OPACITY) +
          ATMOSPHERE_CONFIG.DUST_MIN_OPACITY,
        duration:
          Math.random() *
            (ATMOSPHERE_CONFIG.DUST_DRIFT_SPEED_MAX -
              ATMOSPHERE_CONFIG.DUST_DRIFT_SPEED_MIN) +
          ATMOSPHERE_CONFIG.DUST_DRIFT_SPEED_MIN,
        delay: Math.random() * -20, // Start mid-animation
        blur: Math.random() * 2 + 1,
      });
    }
    dustMotes = motes;
  }

  onMount(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (ATMOSPHERE_CONFIG.ENABLE_DUST) {
      initDust();
    }

    if (!prefersReducedMotion && ATMOSPHERE_CONFIG.ENABLE_QUOTE_PARALLAX) {
      let driftOffset = 0;
      let leftCycleH = 0;
      let rightCycleH = 0;
      let isPaused = false;

      const updateHeights = () => {
        if (leftColumn) {
          const gap = parseFloat(getComputedStyle(leftColumn).gap) || 0;
          leftCycleH = (leftColumn.scrollHeight + gap) / 5;
        }
        if (rightColumn) {
          const gap = parseFloat(getComputedStyle(rightColumn).gap) || 0;
          rightCycleH = (rightColumn.scrollHeight + gap) / 5;
        }
      };

      // Initial calculation after a brief delay to ensure layout is ready
      setTimeout(updateHeights, 200);
      window.addEventListener("resize", updateHeights);

      // Handle visibility changes
      const handleVisibilityChange = () => {
        isPaused = document.visibilityState === 'hidden';
      };
      document.addEventListener('visibilitychange', handleVisibilityChange);

      const updatePositions = () => {
        // Skip animation when tab is hidden
        if (isPaused) return;
        
        driftOffset += ATMOSPHERE_CONFIG.QUOTE_DRIFT_SPEED;
        const scrollY = window.scrollY;

        if (leftColumn && leftCycleH) {
          const rawY =
            -(scrollY * ATMOSPHERE_CONFIG.QUOTE_PARALLAX_STRENGTH) - driftOffset;
          const wrappedY = gsap.utils.wrap(-leftCycleH, 0, rawY);
          gsap.set(leftColumn, { y: wrappedY });
        }

        if (rightColumn && rightCycleH) {
          const rawY =
            scrollY * ATMOSPHERE_CONFIG.QUOTE_PARALLAX_STRENGTH + driftOffset;
          const wrappedY = gsap.utils.wrap(-rightCycleH, 0, rawY);
          gsap.set(rightColumn, { y: wrappedY });
        }
      };

      gsap.ticker.add(updatePositions);
      return () => {
        gsap.ticker.remove(updatePositions);
        window.removeEventListener("resize", updateHeights);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    }
  });
</script>

<div class="atmosphere-container" aria-hidden="true">
  {#if ATMOSPHERE_CONFIG.ENABLE_INK_WASH}
    <InkWashLayer />
  {/if}

  {#if runtimeConfig.ENABLE_GRAIN_DRIFT}
    <div
      class="grain-layer"
      style="--grain-opacity: {runtimeConfig.GRAIN_OPACITY}; --drift-speed: {runtimeConfig.GRAIN_DRIFT_SPEED}; --drift-dist: {runtimeConfig.GRAIN_DRIFT_DISTANCE}"
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
        <filter id="paper-drift-noise">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.65"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#paper-drift-noise)" />
      </svg>
    </div>
  {/if}

  {#if ATMOSPHERE_CONFIG.ENABLE_QUOTE_PARALLAX}
    <div class="parallax-layer">
      <div
        class="quote-column left"
        bind:this={leftColumn}
        style="--quote-opacity: {ATMOSPHERE_CONFIG.QUOTE_OPACITY}; --quote-size: {ATMOSPHERE_CONFIG.QUOTE_FONT_SIZE}"
      >
        {#each Array(5) as _}
          {#each PARALLAX_QUOTES_LEFT as quote}
            <p class="quote-text">{quote}</p>
          {/each}
        {/each}
      </div>

      <div
        class="quote-column right"
        bind:this={rightColumn}
        style="--quote-opacity: {ATMOSPHERE_CONFIG.QUOTE_OPACITY}; --quote-size: {ATMOSPHERE_CONFIG.QUOTE_FONT_SIZE}"
      >
        {#each Array(5) as _}
          {#each PARALLAX_QUOTES_RIGHT as quote}
            <p class="quote-text">{quote}</p>
          {/each}
        {/each}
      </div>
    </div>
  {/if}

  {#if ATMOSPHERE_CONFIG.ENABLE_EPHEMERA}
    <EphemeraLayer />
  {/if}

  {#if ATMOSPHERE_CONFIG.ENABLE_INK_DRIPS}
    <InkDripLayer />
  {/if}

  {#if ATMOSPHERE_CONFIG.ENABLE_DUST}
    <div class="dust-layer">
      {#each dustMotes as mote (mote.id)}
        <div
          class="dust-mote"
          style="
            left: {mote.x}%;
            top: {mote.y}%;
            width: {mote.size}px;
            height: {mote.size}px;
            opacity: {mote.opacity};
            filter: blur({mote.blur}px);
            animation-duration: {mote.duration}s;
            animation-delay: {mote.delay}s;
          "
        ></div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .atmosphere-container {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 0;
    overflow: hidden;
  }

  /* Layer 1: Grain Drift */
  .grain-layer {
    position: absolute;
    inset: -100px;
    opacity: var(--grain-opacity);
    mix-blend-mode: multiply;
  }

  @media (prefers-reduced-motion: no-preference) {
    .grain-layer {
      animation: drift var(--drift-speed) linear infinite;
    }
  }

  @keyframes drift {
    0% {
      transform: translate(0, 0);
    }
    33% {
      transform: translate(var(--drift-dist), calc(var(--drift-dist) * -0.5));
    }
    66% {
      transform: translate(calc(var(--drift-dist) * -0.5), var(--drift-dist));
    }
    100% {
      transform: translate(0, 0);
    }
  }

  /* Layer 2: Quote Parallax */
  .parallax-layer {
    position: absolute;
    inset: 0;
    display: flex;
    justify-content: space-between;
    padding: 0 5%;
    mask-image: linear-gradient(
      to bottom,
      transparent,
      black 15%,
      black 85%,
      transparent
    );
    -webkit-mask-image: linear-gradient(
      to bottom,
      transparent,
      black 15%,
      black 85%,
      transparent
    );
  }

  .quote-column {
    width: 200px;
    display: flex;
    flex-direction: column;
    gap: 8rem;
    opacity: var(--quote-opacity);
  }

  .quote-text {
    font-family: var(--font-family-serif);
    font-size: var(--quote-size);
    font-style: italic;
    line-height: 1.6;
    color: var(--color-text);
  }

  .quote-column.left {
    text-align: left;
  }
  .quote-column.right {
    text-align: right;
  }

  /* Layer 3: Dust Motes */
  .dust-layer {
    position: absolute;
    inset: 0;
  }

  .dust-mote {
    position: absolute;
    background: var(--color-text);
    border-radius: 50%;
  }

  @media (prefers-reduced-motion: no-preference) {
    .dust-mote {
      animation: float infinite ease-in-out;
    }
  }

  @keyframes float {
    0%,
    100% {
      transform: translate(0, 0);
    }
    25% {
      transform: translate(20px, -30px);
    }
    50% {
      transform: translate(-15px, 20px);
    }
    75% {
      transform: translate(10px, -15px);
    }
  }
</style>
