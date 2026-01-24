<script lang="ts">
  import { reveal } from "$lib/motion/reveal";
  import CanvasPaint from "./CanvasPaint.svelte";
  import AboutBackdrop from "./AboutBackdrop.svelte";
  import GlassOverlay from "$lib/ui/GlassOverlay.svelte";

  interface Props {
    delay?: number;
    class?: string;
  }

  let { 
    delay = 0,
    class: className = "" 
  }: Props = $props();

  // Content data
  const aboutText = "No words can describe this elitist, degenerate, award-winning yapper. Luckily, the streams can.";
  const likes = ["BL", "Anime", "Art crimes", "Bad games", "Yapping"];
  const streams = "~2.1/year";
  const millionDollars = "do NOT give her a million dollars.";

  let isHovered = $state(false);
</script>

<div 
  class="framed-artwork {className}"
  class:is-hovered={isHovered}
  use:reveal={{ delay, y: 20, scale: 0.98 }}
  role="presentation"
  onmouseenter={() => isHovered = true}
  onmouseleave={() => isHovered = false}
>
  <!-- Outer Frame -->
  <div class="frame-outer">
    <!-- Frame bevel layers -->
    <div class="frame-bevel frame-bevel-outer" aria-hidden="true"></div>
    <div class="frame-bevel frame-bevel-inner" aria-hidden="true"></div>
    
    <!-- Inner Canvas Area -->
    <div class="canvas-area">
      <!-- 4-panel tinted backdrop -->
      <AboutBackdrop />
      
      <!-- Canvas texture base -->
      <div class="canvas-texture" aria-hidden="true"></div>
      
      <!-- PAINTERLY BACKGROUND LAYER - the real art -->
      <CanvasPaint />

      <!-- Hover sheen overlay -->
      <div class="canvas-sheen" aria-hidden="true"></div>
      
      <!-- Subtle glass overlay -->
      <GlassOverlay showCracks={true} intensity={0.35} shimmer={false} />

      <!-- Content Layer -->
      <div class="art-content">
        <!-- About: top-left caption style -->
        <div class="content-block about-block">
          <span class="label">About</span>
          <p class="value value-quote">{aboutText}</p>
        </div>

        <!-- Likes: centered with delicate underline -->
        <div class="content-block likes-block">
          <span class="label">Likes</span>
          <ul class="likes-list">
            {#each likes as like, i}
              <li class="like-item value-strong">{like}</li>
            {/each}
          </ul>
          <div class="delicate-underline" aria-hidden="true"></div>
        </div>

        <!-- Streams: gallery label chip style -->
        <div class="content-block streams-block">
          <div class="gallery-chip">
            <span class="chip-label">Streams</span>
            <span class="chip-value">{streams}</span>
          </div>
        </div>

        <!-- Million dollars: playful annotation -->
        <div class="content-block money-block">
          <span class="value value-handwritten">{millionDollars}</span>
          <!-- Tiny doodle: sparkle/star -->
          <svg class="money-doodle" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 2 L11 7 L16 8 L12 11 L13 16 L10 13 L7 16 L8 11 L4 8 L9 7 Z" 
                  fill="none" 
                  stroke="var(--color-gold-foil)" 
                  stroke-width="1" 
                  opacity="0.6"/>
          </svg>
        </div>
      </div>
    </div>

    <!-- Brass plaque at bottom-right -->
    <div class="brass-plaque">
      <span class="plaque-text">Rox</span>
    </div>
  </div>
</div>

<style>
  .framed-artwork {
    --frame-thickness: 16px;
    --frame-color-light: #8B7355;
    --frame-color-mid: #6B5A45;
    --frame-color-dark: #4A3F32;
    --bevel-highlight: rgba(255, 255, 255, 0.15);
    --bevel-shadow: rgba(0, 0, 0, 0.25);
    
    /* Wobble animation variables */
    --wobble-tilt: 1.4deg;
    --wobble-duration: 12s;
    
    position: relative;
    max-width: 720px;
    margin: 0 auto;
    transition: transform var(--motion-dur-base) var(--motion-ease-premium),
                filter var(--motion-dur-base) var(--motion-ease-premium);
  }

  /* Hover lift effect */
  .framed-artwork.is-hovered {
    transform: translateY(-2px);
  }

  @media (prefers-reduced-motion: reduce) {
    .framed-artwork,
    .framed-artwork.is-hovered {
      transform: none;
      transition: none;
    }
  }

  /* ========== IDLE WOBBLE ANIMATION ========== */
  /* The frame "fights gravity" - tilts, holds, shakes, repeats */
  
  @keyframes frame-wobble {
    /* Start centered */
    0% {
      transform: translate3d(0, 0, 0) rotate(0deg);
    }
    /* Slowly tilt left */
    25% {
      transform: translate3d(0, 0, 0) rotate(calc(-1 * var(--wobble-tilt)));
    }
    /* Hold left */
    32% {
      transform: translate3d(0, 0, 0) rotate(calc(-1 * var(--wobble-tilt)));
    }
    /* Micro-shake burst (quick jitters) */
    33% {
      transform: translate3d(1px, 1px, 0) rotate(calc(-1 * var(--wobble-tilt) + 0.3deg));
    }
    34% {
      transform: translate3d(-1px, 0, 0) rotate(calc(-1 * var(--wobble-tilt) - 0.4deg));
    }
    35% {
      transform: translate3d(0.5px, 1px, 0) rotate(calc(-1 * var(--wobble-tilt) + 0.2deg));
    }
    36% {
      transform: translate3d(0, 0, 0) rotate(calc(-1 * var(--wobble-tilt)));
    }
    /* Cross through center to right */
    50% {
      transform: translate3d(0, 0, 0) rotate(0deg);
    }
    /* Tilt right */
    75% {
      transform: translate3d(0, 0, 0) rotate(var(--wobble-tilt));
    }
    /* Hold right */
    82% {
      transform: translate3d(0, 0, 0) rotate(var(--wobble-tilt));
    }
    /* Micro-shake burst again */
    83% {
      transform: translate3d(-1px, 1px, 0) rotate(calc(var(--wobble-tilt) - 0.35deg));
    }
    84% {
      transform: translate3d(1px, 0, 0) rotate(calc(var(--wobble-tilt) + 0.4deg));
    }
    85% {
      transform: translate3d(-0.5px, 1px, 0) rotate(calc(var(--wobble-tilt) - 0.25deg));
    }
    86% {
      transform: translate3d(0, 0, 0) rotate(var(--wobble-tilt));
    }
    /* Return to center */
    100% {
      transform: translate3d(0, 0, 0) rotate(0deg);
    }
  }

  /* ========== OUTER FRAME ========== */
  .frame-outer {
    position: relative;
    padding: var(--frame-thickness);
    background: linear-gradient(
      135deg,
      var(--frame-color-light) 0%,
      var(--frame-color-mid) 40%,
      var(--frame-color-dark) 100%
    );
    border-radius: 3px;
    box-shadow:
      /* Cast shadow onto page */
      0 8px 32px rgba(0, 0, 0, 0.15),
      0 4px 12px rgba(0, 0, 0, 0.1),
      /* Subtle outer edge imperfection */
      inset 0 0 0 1px rgba(0, 0, 0, 0.1),
      /* Wood grain hint */
      inset 0 1px 0 rgba(255, 255, 255, 0.08);
    transition: box-shadow var(--motion-dur-base) var(--motion-ease-premium);
    
    /* Wobble animation - frame fights gravity */
    transform-origin: 50% 88%;
    will-change: transform;
    animation: frame-wobble var(--wobble-duration) ease-in-out infinite;
  }

  /* Pause wobble on hover so users can read without motion */
  .framed-artwork.is-hovered .frame-outer {
    animation-play-state: paused;
  }

  /* Disable wobble for reduced motion */
  @media (prefers-reduced-motion: reduce) {
    .frame-outer {
      animation: none;
      will-change: auto;
    }
  }

  /* Reduce wobble amplitude on mobile for readability */
  @media (max-width: 768px) {
    .framed-artwork {
      --wobble-tilt: 0.9deg;
    }
  }

  .framed-artwork.is-hovered .frame-outer {
    box-shadow:
      0 12px 48px rgba(0, 0, 0, 0.2),
      0 6px 16px rgba(0, 0, 0, 0.12),
      inset 0 0 0 1px rgba(0, 0, 0, 0.1),
      inset 0 1px 0 rgba(255, 255, 255, 0.08);
  }

  /* Frame bevel layers */
  .frame-bevel {
    position: absolute;
    pointer-events: none;
  }

  .frame-bevel-outer {
    inset: 0;
    border: 2px solid transparent;
    border-top-color: var(--bevel-highlight);
    border-left-color: var(--bevel-highlight);
    border-bottom-color: var(--bevel-shadow);
    border-right-color: var(--bevel-shadow);
    border-radius: 3px;
  }

  .frame-bevel-inner {
    inset: calc(var(--frame-thickness) - 3px);
    border: 2px solid transparent;
    border-top-color: var(--bevel-shadow);
    border-left-color: var(--bevel-shadow);
    border-bottom-color: var(--bevel-highlight);
    border-right-color: var(--bevel-highlight);
    border-radius: 2px;
  }

  /* ========== CANVAS AREA ========== */
  .canvas-area {
    position: relative;
    background: var(--color-paper-warm);
    min-height: 320px;
    overflow: hidden;
    border-radius: 1px;
    /* Inset shadow for canvas depth */
    box-shadow:
      inset 0 2px 8px rgba(0, 0, 0, 0.08),
      inset 0 0 0 1px rgba(0, 0, 0, 0.05);
  }

  /* Canvas texture overlay */
  .canvas-texture {
    position: absolute;
    inset: 0;
    background-image: 
      /* Fine canvas weave */
      repeating-linear-gradient(
        0deg,
        transparent 0px,
        transparent 1px,
        rgba(0, 0, 0, 0.015) 1px,
        rgba(0, 0, 0, 0.015) 2px
      ),
      repeating-linear-gradient(
        90deg,
        transparent 0px,
        transparent 1px,
        rgba(0, 0, 0, 0.012) 1px,
        rgba(0, 0, 0, 0.012) 2px
      );
    background-size: 3px 3px;
    pointer-events: none;
    opacity: 0.7;
  }

  /* Canvas sheen (diagonal highlight sweep) */
  .canvas-sheen {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      135deg,
      transparent 0%,
      transparent 40%,
      rgba(255, 255, 255, 0.06) 50%,
      transparent 60%,
      transparent 100%
    );
    opacity: 0;
    transform: translateX(-100%);
    transition: opacity var(--motion-dur-base) var(--motion-ease-premium);
    pointer-events: none;
  }

  .framed-artwork.is-hovered .canvas-sheen {
    opacity: 1;
    animation: sheen-sweep 0.8s var(--motion-ease-premium) forwards;
  }

  @keyframes sheen-sweep {
    from {
      transform: translateX(-100%);
    }
    to {
      transform: translateX(100%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .canvas-sheen {
      display: none;
    }
  }

  /* ========== CONTENT LAYER ========== */
  .art-content {
    position: relative;
    z-index: 2;
    padding: 2rem 2.5rem;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    min-height: 280px;
  }

  .content-block {
    position: relative;
  }

  /* Labels: subdued, small-caps, typewriter vibe */
  .label {
    display: block;
    font-family: var(--font-family-sans);
    font-size: 0.6rem;
    font-weight: 500;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--color-ink-muted);
    opacity: 0.7;
    margin-bottom: 0.4rem;
  }

  /* Value styles - distinguished typography */
  .value {
    color: var(--color-ink);
  }

  /* About: refined italic serif (quote-like) */
  .value-quote {
    font-family: var(--font-family-serif);
    font-size: 3rem;
    font-style: italic;
    font-weight: 400;
    line-height: 1.7;
    color: var(--color-ink-soft);
    margin: 0;
    max-width: 520px;
    /* Subtle backing for readability */
    background: linear-gradient(
      to right,
      rgba(253, 252, 250, 0.6) 0%,
      rgba(253, 252, 250, 0.3) 100%
    );
    padding: 0.5rem 0.75rem;
    margin-left: -0.75rem;
    border-radius: 2px;
  }

  /* Likes: slightly heavier serif */
  .likes-block {
    text-align: center;
    margin-top: 0.5rem;
  }

  .likes-block .label {
    text-align: center;
  }

  .likes-list {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.4rem 1rem;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .like-item {
    font-family: var(--font-family-serif);
    font-size: 0.95rem;
    font-weight: 600;
    color: var(--color-ink);
    letter-spacing: 0.02em;
  }

  .like-item:not(:last-child)::after {
    content: "·";
    margin-left: 1rem;
    color: var(--color-ink-muted);
    opacity: 0.5;
  }

  .delicate-underline {
    width: 60%;
    max-width: 200px;
    height: 1px;
    margin: 0.75rem auto 0;
    background: linear-gradient(
      90deg,
      transparent 0%,
      var(--color-ink-muted) 20%,
      var(--color-ink-muted) 80%,
      transparent 100%
    );
    opacity: 0.25;
  }

  /* Streams: gallery chip style */
  .streams-block {
    position: absolute;
    bottom: 2rem;
    left: 2.5rem;
  }

  .gallery-chip {
    display: inline-flex;
    align-items: baseline;
    gap: 0.5rem;
    background: rgba(253, 252, 250, 0.85);
    padding: 0.35rem 0.75rem;
    border-radius: 2px;
    border: 1px solid rgba(0, 0, 0, 0.06);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  }

  .chip-label {
    font-family: var(--font-family-sans);
    font-size: 0.55rem;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--color-ink-muted);
  }

  .chip-value {
    font-family: var(--font-family-serif);
    font-size: 0.85rem;
    font-weight: 500;
    color: var(--color-ink);
  }

  /* Million dollars: handwritten-ish, slightly rotated */
  .money-block {
    position: absolute;
    bottom: 2.5rem;
    right: 2rem;
    display: flex;
    align-items: center;
    gap: 0.4rem;
    transform: rotate(-2deg);
  }

  .value-handwritten {
    font-family: var(--font-family-serif);
    font-size: 0.85rem;
    font-style: italic;
    font-weight: 400;
    color: var(--color-ink-soft);
    letter-spacing: 0.01em;
  }

  .money-doodle {
    width: 16px;
    height: 16px;
  }

  /* ========== BRASS PLAQUE ========== */
  .brass-plaque {
    position: absolute;
    bottom: 4px;
    right: calc(var(--frame-thickness) + 12px);
    background: linear-gradient(
      180deg,
      #D4A84B 0%,
      #B8923E 50%,
      #9A7A32 100%
    );
    padding: 2px 8px;
    border-radius: 1px;
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.2),
      inset 0 1px 0 rgba(255, 255, 255, 0.3),
      inset 0 -1px 0 rgba(0, 0, 0, 0.1);
  }

  .plaque-text {
    font-family: var(--font-family-sans);
    font-size: 0.5rem;
    font-weight: 600;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: #2A2218;
    text-shadow: 0 1px 0 rgba(255, 255, 255, 0.2);
  }

  /* ========== MOBILE RESPONSIVE ========== */
  @media (max-width: 768px) {
    .framed-artwork {
      --frame-thickness: 10px;
      margin: 0 0.5rem;
    }

    .canvas-area {
      min-height: 360px;
    }

    .art-content {
      padding: 1.5rem;
      gap: 1.25rem;
    }

    .value-quote {
      font-size: 0.9rem;
      padding: 0.4rem 0.5rem;
      margin-left: -0.5rem;
    }

    .likes-list {
      gap: 0.3rem 0.75rem;
    }

    .like-item {
      font-size: 0.85rem;
    }

    .like-item:not(:last-child)::after {
      margin-left: 0.75rem;
    }

    /* Stack streams and money vertically on mobile */
    .streams-block {
      position: relative;
      bottom: auto;
      left: auto;
      text-align: center;
      margin-top: 0.5rem;
    }

    .money-block {
      position: relative;
      bottom: auto;
      right: auto;
      justify-content: center;
      transform: rotate(-1deg);
      margin-top: 0.75rem;
    }

    /* Simplify paint effects */
    .drop-2,
    .drop-5 {
      display: none;
    }

    .brass-plaque {
      right: calc(var(--frame-thickness) + 8px);
      bottom: 3px;
      padding: 1px 6px;
    }

    .plaque-text {
      font-size: 0.45rem;
    }
  }

  @media (max-width: 480px) {
    .framed-artwork {
      --frame-thickness: 8px;
    }

    .art-content {
      padding: 1.25rem 1rem;
    }

    .label {
      font-size: 0.55rem;
    }

    .value-quote {
      font-size: 0.85rem;
    }

    .like-item {
      font-size: 0.8rem;
    }

    .gallery-chip {
      padding: 0.25rem 0.5rem;
    }

    .chip-value {
      font-size: 0.8rem;
    }

    .value-handwritten {
      font-size: 0.8rem;
    }
  }

  /* ========== LARGE SCREENS ========== */
  @media (min-width: 1024px) {
    .framed-artwork {
      --frame-thickness: 20px;
    }

    .canvas-area {
      min-height: 380px;
    }

    .art-content {
      padding: 2.5rem 3rem;
    }

    .value-quote {
      font-size: 1.05rem;
    }

    .like-item {
      font-size: 1rem;
    }
  }
</style>
