<script lang="ts">
  import { reveal } from "$lib/motion/reveal";

  interface Props {
    items?: string[];
    delay?: number;
    class?: string;
  }

  let { 
    items = ["BL", "Anime", "Art crimes", "Bad games", "Yapping"],
    delay = 0,
    class: className = "" 
  }: Props = $props();

  let isHovered = $state(false);
  let isPressed = $state(false);
</script>

<div 
  class="heart-pin-artifact {className}"
  class:is-hovered={isHovered}
  class:is-pressed={isPressed}
  use:reveal={{ delay, y: 10, scale: 0.9 }}
  role="presentation"
  onmouseenter={() => isHovered = true}
  onmouseleave={() => { isHovered = false; isPressed = false; }}
  onmousedown={() => isPressed = true}
  onmouseup={() => isPressed = false}
  ontouchstart={() => isPressed = true}
  ontouchend={() => isPressed = false}
>
  <!-- Accessible label for screen readers -->
  <span class="sr-only">Heart pin showing likes: {items.join(', ')}</span>
  
  <!-- Heart shape container -->
  <div class="heart-container">
    <!-- Heart SVG - Pencil Sketch Style -->
    <svg 
      class="heart-svg" 
      viewBox="0 0 100 95" 
      aria-hidden="true"
    >
      <!-- Ghost under-sketch - construction line -->
      <path 
        class="sketch-ghost"
        d="M50 85
           C22 63, 8 45, 8 30
           C8 14, 22 7, 36 7
           C46 7, 50 14, 50 22
           C50 14, 54 7, 64 7
           C78 7, 92 14, 92 30
           C92 45, 78 63, 50 85Z"
      />
      
      <!-- Main heart outline - hand-drawn imperfect path -->
      <path 
        class="sketch-main heart-outline"
        d="M50 83
           C24 62, 10 44, 10 29
           C10 15, 23 9, 35 9
           C44 9, 49 15, 50 21
           C51 15, 56 9, 65 9
           C77 9, 90 15, 90 29
           C90 44, 76 62, 50 83Z"
      />
      
      <!-- Second pass for thickness variation -->
      <path 
        class="sketch-pass-2"
        d="M50 81
           C26 61, 12 43, 12 28
           C12 16, 24 10, 35 10
           M65 10
           C76 10, 88 16, 88 28
           C88 43, 74 61, 50 81"
      />
      
      <!-- Loose scribble inside heart for texture -->
      <g class="sketch-hatch">
        <path d="M28 28 Q30 32, 28 36" />
        <path d="M32 34 Q34 38, 32 42" />
        <path d="M68 28 Q70 32, 68 36" />
        <path d="M72 34 Q74 38, 72 42" />
        <path d="M45 55 Q50 58, 55 55" />
        <path d="M40 45 Q42 48, 40 52" />
        <path d="M60 45 Q58 48, 60 52" />
      </g>
      
      <!-- Pin head at top - sketched circles -->
      <circle class="sketch-main" cx="50" cy="14" r="5" />
      <circle class="sketch-soft" cx="50" cy="14" r="2" />
      <path class="sketch-soft" d="M48 14 L52 14 M50 12 L50 16" />
      
      <!-- "LIKES" text - handwritten style -->
      <text 
        x="50" 
        y="52" 
        text-anchor="middle" 
        class="sketch-text"
      >LIKES</text>
      
      <!-- Motion lines for hover - drawn swooshes -->
      <g class="motion-lines">
        <path d="M5 40 Q2 45, 5 50" />
        <path d="M3 44 Q0 48, 3 52" />
        <path d="M95 40 Q98 45, 95 50" />
        <path d="M97 44 Q100 48, 97 52" />
        <!-- Little stars / hearts doodles -->
        <path d="M8 60 L10 63 L8 66 L6 63 Z" />
        <path d="M92 58 L94 61 L92 64 L90 61 Z" />
      </g>
    </svg>
  </div>
  
  <!-- Caption strip below -->
  <div class="caption-strip">
    {#each items as item, i}
      <span class="caption-item font-sans">
        {item}{#if i < items.length - 1}<span class="separator">·</span>{/if}
      </span>
    {/each}
  </div>
</div>

<style>
  /* Sketch color tokens */
  :root {
    --sketch-stroke: #4a4a52;
    --sketch-stroke-soft: #6b6b75;
    --sketch-stroke-faint: #9090a0;
  }

  /* Screen reader only */
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .heart-pin-artifact {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    cursor: default;
    transition: transform var(--transition-bounce);
  }

  .heart-pin-artifact.is-hovered {
    transform: translateY(-2px);
  }

  /* Sketch base styles */
  .sketch-ghost {
    fill: none;
    stroke: var(--sketch-stroke-faint);
    stroke-width: 0.8;
    opacity: 0.2;
    stroke-dasharray: 3 2;
  }

  .sketch-main {
    fill: none;
    stroke: var(--sketch-stroke);
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0.85;
  }

  .sketch-pass-2 {
    fill: none;
    stroke: var(--sketch-stroke-soft);
    stroke-width: 1;
    stroke-linecap: round;
    opacity: 0.4;
  }

  .sketch-soft {
    fill: none;
    stroke: var(--sketch-stroke-soft);
    stroke-width: 1;
    stroke-linecap: round;
    opacity: 0.6;
  }

  .sketch-hatch path {
    fill: none;
    stroke: var(--sketch-stroke-faint);
    stroke-width: 0.8;
    opacity: 0.3;
  }

  .sketch-text {
    font-family: var(--font-family-sans);
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.1em;
    fill: var(--sketch-stroke);
    opacity: 0.7;
  }

  .motion-lines path {
    fill: none;
    stroke: var(--sketch-stroke-faint);
    stroke-width: 0.8;
    stroke-linecap: round;
    opacity: 0;
    stroke-dasharray: 20;
    stroke-dashoffset: 20;
    transition: opacity 0.3s ease, stroke-dashoffset 0.4s ease;
  }

  /* Hover effects */
  .heart-pin-artifact.is-hovered .sketch-main {
    opacity: 1;
    stroke: #3a3a42;
    transition: opacity 0.2s ease, stroke 0.2s ease;
  }

  .heart-pin-artifact.is-hovered .heart-svg {
    animation: heartbeat-sketch 0.8s ease-in-out infinite;
  }

  .heart-pin-artifact.is-hovered .motion-lines path {
    opacity: 0.5;
    stroke-dashoffset: 0;
  }

  @keyframes heartbeat-sketch {
    0%, 100% { transform: scale(1); }
    15% { transform: scale(1.08); }
    30% { transform: scale(1); }
    45% { transform: scale(1.06); }
    60% { transform: scale(1); }
  }

  @media (prefers-reduced-motion: reduce) {
    .heart-pin-artifact.is-hovered {
      transform: none;
    }
    .heart-pin-artifact.is-hovered .heart-svg {
      animation: none;
      transform: scale(1.03);
    }
    .heart-pin-artifact.is-hovered .motion-lines path {
      stroke-dashoffset: 0;
    }
  }

  /* Click/press effect - heart squeeze */
  .heart-pin-artifact.is-pressed {
    transform: scale(0.92);
  }

  .heart-pin-artifact.is-pressed .heart-svg {
    animation: heart-squeeze 0.2s ease-out forwards;
  }

  @keyframes heart-squeeze {
    0% { transform: scale(1); }
    50% { transform: scale(0.85) rotate(-5deg); }
    100% { transform: scale(0.95) rotate(0deg); }
  }

  .heart-container {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .heart-svg {
    width: 80px;
    height: 76px;
    transition: transform var(--transition-bounce);
  }

  .caption-strip {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.25rem;
    padding: 0.4rem 0.75rem;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 2px;
    box-shadow: 1px 2px 4px rgba(0, 0, 0, 0.05);
    max-width: 180px;
    text-align: center;
  }

  .caption-item {
    font-size: 0.65rem;
    font-weight: 500;
    color: var(--color-ink-soft);
    white-space: nowrap;
  }

  .separator {
    margin: 0 0.15rem;
    color: var(--color-ink-muted);
  }
</style>
