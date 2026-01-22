<script lang="ts">
  import { reveal } from "$lib/motion/reveal";

  interface Props {
    variant?: "stars" | "swirl" | "arrow" | "hearts" | "random";
    delay?: number;
    class?: string;
  }

  let { 
    variant = "random",
    delay = 0,
    class: className = "" 
  }: Props = $props();

  // Pick random variant if "random" - computed at mount time
  const variants: Array<"stars" | "swirl" | "arrow" | "hearts"> = ["stars", "swirl", "arrow", "hearts"];
  const randomPick = variants[Math.floor(Math.random() * variants.length)];
  
  // Use $derived to properly reference the prop
  const actualVariant = $derived(variant === "random" ? randomPick : variant);

  let isHovered = $state(false);
</script>

<div 
  class="margin-doodle doodle-{actualVariant} {className}"
  class:is-hovered={isHovered}
  use:reveal={{ delay, scale: 0.8 }}
  role="presentation"
  aria-hidden="true"
  onmouseenter={() => isHovered = true}
  onmouseleave={() => isHovered = false}
>
  {#if actualVariant === "stars"}
    <!-- Tiny star cluster -->
    <svg class="doodle-svg" viewBox="0 0 40 40" aria-hidden="true">
      <!-- Big star -->
      <path 
        class="sketch-main star-1"
        d="M20 4 L22 14 L32 16 L22 18 L20 28 L18 18 L8 16 L18 14 Z"
      />
      <!-- Small star 1 -->
      <path 
        class="sketch-soft star-2"
        d="M32 8 L33 11 L36 12 L33 13 L32 16 L31 13 L28 12 L31 11 Z"
      />
      <!-- Small star 2 -->
      <path 
        class="sketch-soft star-3"
        d="M10 26 L11 28 L13 29 L11 30 L10 32 L9 30 L7 29 L9 28 Z"
      />
      <!-- Sparkle dots -->
      <circle class="sketch-dot" cx="6" cy="10" r="1" />
      <circle class="sketch-dot" cx="35" cy="28" r="0.8" />
    </svg>
    
  {:else if actualVariant === "swirl"}
    <!-- Decorative swirl -->
    <svg class="doodle-svg" viewBox="0 0 40 40" aria-hidden="true">
      <path 
        class="sketch-main swirl"
        d="M8 20 
           Q8 8, 20 8 
           Q32 8, 32 20 
           Q32 28, 24 28 
           Q18 28, 18 22 
           Q18 18, 22 18"
      />
      <!-- Swirl end dot -->
      <circle class="sketch-dot swirl-end" cx="22" cy="18" r="1.5" />
      <!-- Little flourish -->
      <path 
        class="sketch-soft"
        d="M5 18 Q3 20, 5 22"
      />
    </svg>
    
  {:else if actualVariant === "arrow"}
    <!-- Pointing arrow with scribble -->
    <svg class="doodle-svg" viewBox="0 0 50 30" aria-hidden="true">
      <!-- Arrow line -->
      <path 
        class="sketch-main arrow-line"
        d="M5 15 Q20 15, 35 15"
      />
      <!-- Arrow head -->
      <path 
        class="sketch-main arrow-head"
        d="M30 8 L40 15 L30 22"
      />
      <!-- Scribble accent below -->
      <path 
        class="sketch-soft"
        d="M10 22 Q15 20, 20 22 Q25 24, 30 22"
      />
    </svg>
    
  {:else if actualVariant === "hearts"}
    <!-- Tiny hearts cluster -->
    <svg class="doodle-svg" viewBox="0 0 40 35" aria-hidden="true">
      <!-- Big heart -->
      <path 
        class="sketch-main heart-1"
        d="M20 30
           C10 22, 5 15, 5 10
           C5 4, 10 2, 15 5
           C18 7, 20 10, 20 12
           C20 10, 22 7, 25 5
           C30 2, 35 4, 35 10
           C35 15, 30 22, 20 30Z"
      />
      <!-- Small heart -->
      <path 
        class="sketch-soft heart-2"
        d="M34 4 
           Q32 2, 33 1
           Q34 0, 35 1
           Q36 0, 37 1
           Q38 2, 36 4
           L35 5 Z"
      />
      <!-- Tiny heart -->
      <path 
        class="sketch-soft heart-3"
        d="M8 3 Q7 2, 8 1 Q9 1, 9 2 L8 3"
      />
    </svg>
  {/if}
</div>

<style>
  /* Sketch color tokens */
  :root {
    --sketch-stroke: #4a4a52;
    --sketch-stroke-soft: #6b6b75;
    --sketch-stroke-faint: #9090a0;
  }

  .margin-doodle {
    display: inline-block;
    cursor: default;
    opacity: 0.6;
    transition: opacity 0.3s ease, transform 0.3s ease;
  }

  .margin-doodle.is-hovered {
    opacity: 0.9;
    transform: scale(1.1);
  }

  @media (prefers-reduced-motion: reduce) {
    .margin-doodle.is-hovered {
      transform: none;
    }
  }

  .doodle-svg {
    width: 24px;
    height: 24px;
  }

  .doodle-arrow .doodle-svg {
    width: 32px;
    height: 20px;
  }

  /* Sketch styles */
  .sketch-main {
    fill: none;
    stroke: var(--sketch-stroke);
    stroke-width: 1.2;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0.8;
  }

  .sketch-soft {
    fill: none;
    stroke: var(--sketch-stroke-soft);
    stroke-width: 0.8;
    stroke-linecap: round;
    opacity: 0.5;
  }

  .sketch-dot {
    fill: var(--sketch-stroke-soft);
    opacity: 0.5;
  }

  /* Star animations on hover */
  .margin-doodle.is-hovered .star-1 {
    animation: star-twinkle 0.6s ease-in-out;
  }
  
  .margin-doodle.is-hovered .star-2 {
    animation: star-twinkle 0.5s ease-in-out 0.1s;
  }
  
  .margin-doodle.is-hovered .star-3 {
    animation: star-twinkle 0.5s ease-in-out 0.2s;
  }

  @keyframes star-twinkle {
    0%, 100% { transform: scale(1); opacity: 0.8; }
    50% { transform: scale(1.2); opacity: 1; }
  }

  /* Swirl draw animation on hover */
  .margin-doodle.is-hovered .swirl {
    stroke-dasharray: 100;
    animation: swirl-draw 0.6s ease-out forwards;
  }

  @keyframes swirl-draw {
    from { stroke-dashoffset: 100; }
    to { stroke-dashoffset: 0; }
  }

  /* Arrow pulse on hover */
  .margin-doodle.is-hovered .arrow-line,
  .margin-doodle.is-hovered .arrow-head {
    animation: arrow-pulse 0.4s ease-out;
  }

  @keyframes arrow-pulse {
    0% { transform: translateX(0); }
    50% { transform: translateX(3px); }
    100% { transform: translateX(0); }
  }

  /* Heart beat on hover */
  .margin-doodle.is-hovered .heart-1 {
    animation: mini-heartbeat 0.5s ease-in-out;
    transform-origin: center;
  }

  @keyframes mini-heartbeat {
    0%, 100% { transform: scale(1); }
    30% { transform: scale(1.15); }
    60% { transform: scale(0.95); }
  }

  @media (prefers-reduced-motion: reduce) {
    .margin-doodle.is-hovered .star-1,
    .margin-doodle.is-hovered .star-2,
    .margin-doodle.is-hovered .star-3,
    .margin-doodle.is-hovered .swirl,
    .margin-doodle.is-hovered .arrow-line,
    .margin-doodle.is-hovered .arrow-head,
    .margin-doodle.is-hovered .heart-1 {
      animation: none;
    }
  }
</style>
