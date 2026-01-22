<script lang="ts">
  import { reveal } from "$lib/motion/reveal";

  interface Props {
    text: string;
    variant?: "tape" | "tab" | "scribble";
    color?: "pink" | "blue" | "lavender" | "peach" | "mint";
    rotation?: number;
    delay?: number;
    class?: string;
  }

  let { 
    text,
    variant = "tape",
    color = "pink",
    rotation = 0,
    delay = 0,
    class: className = "" 
  }: Props = $props();

  const colorMap = {
    pink: { bg: "var(--color-postit-pink)", border: "#F48FB1" },
    blue: { bg: "var(--color-postit-blue)", border: "#81D4FA" },
    lavender: { bg: "var(--color-accent-lavender)", border: "#7E57C2" },
    peach: { bg: "var(--color-accent-peach)", border: "#FFAB91" },
    mint: { bg: "var(--color-postit-green)", border: "#A5D6A7" },
  };

  // Use $derived to reactively get the colors based on the color prop
  const colors = $derived(colorMap[color] || colorMap.pink);

  let isHovered = $state(false);
  let isPressed = $state(false);
</script>

<span 
  class="washi-label variant-{variant} {className}"
  class:is-hovered={isHovered}
  class:is-pressed={isPressed}
  style="
    --label-rotation: {rotation}deg;
    --label-color: {colors.border};
  "
  use:reveal={{ delay, scale: 0.9 }}
  role="button"
  tabindex="0"
  onmouseenter={() => isHovered = true}
  onmouseleave={() => { isHovered = false; isPressed = false; }}
  onmousedown={() => isPressed = true}
  onmouseup={() => isPressed = false}
  ontouchstart={() => isPressed = true}
  ontouchend={() => isPressed = false}
  onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') isPressed = true; }}
  onkeyup={() => isPressed = false}
>
  <span class="label-text font-sans">{text}</span>
  
  <!-- All variants use sketch underlines -->
  <svg class="sketch-underline" viewBox="0 0 100 12" aria-hidden="true" preserveAspectRatio="none">
    {#if variant === "tape"}
      <!-- Double wavy underline for tape -->
      <path 
        class="sketch-line main-line"
        d="M2 4 Q15 2, 30 4 T60 4 T90 4 Q95 4, 98 4" 
      />
      <path 
        class="sketch-line second-line"
        d="M2 8 Q15 6, 30 8 T60 8 T90 8 Q95 8, 98 8" 
      />
    {:else if variant === "tab"}
      <!-- Box underline with corner for tab -->
      <path 
        class="sketch-line main-line"
        d="M2 10 L2 2 L98 2 L98 10" 
      />
    {:else}
      <!-- Scribble underline -->
      <path 
        class="sketch-line main-line"
        d="M2 6 Q10 3, 20 6 T40 6 T60 6 T80 6 Q90 6, 98 6" 
      />
      <path 
        class="sketch-line scribble-accent"
        d="M5 8 Q15 5, 25 8 T45 8" 
      />
    {/if}
  </svg>
</span>

<style>
  .washi-label {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 0.25rem 0.5rem 0.5rem;
    font-size: 0.7rem;
    font-weight: 500;
    transform: rotate(var(--label-rotation, 0deg));
    transition: transform var(--transition-bounce);
    cursor: default;
    gap: 0.125rem;
  }

  .washi-label.is-hovered {
    transform: rotate(0deg) scale(1.08);
    z-index: 5;
  }

  .washi-label.is-hovered .sketch-line {
    opacity: 0.9;
    stroke-width: 1.6;
  }

  @media (prefers-reduced-motion: reduce) {
    .washi-label.is-hovered {
      transform: rotate(var(--label-rotation, 0deg));
    }
  }

  .washi-label.is-pressed {
    transform: scale(0.95) rotate(0deg);
  }

  .label-text {
    position: relative;
    z-index: 2;
    color: var(--color-ink);
    white-space: nowrap;
    font-weight: 600;
  }

  /* Sketch underline SVG */
  .sketch-underline {
    position: absolute;
    bottom: -2px;
    left: -4px;
    right: -4px;
    width: calc(100% + 8px);
    height: 12px;
    pointer-events: none;
  }

  .sketch-line {
    fill: none;
    stroke: var(--label-color, #6b6b75);
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: opacity 0.2s ease, stroke-width 0.2s ease;
  }

  .main-line {
    stroke-width: 1.2;
    opacity: 0.75;
  }

  .second-line {
    stroke-width: 1;
    opacity: 0.5;
  }

  .scribble-accent {
    stroke-width: 0.8;
    opacity: 0.4;
  }

  /* Variant-specific adjustments */
  .variant-tape .sketch-underline {
    height: 14px;
  }

  .variant-tab .main-line {
    stroke-width: 1.3;
  }

  .variant-scribble .sketch-underline {
    height: 10px;
  }

  .variant-scribble .label-text {
    font-style: italic;
    font-weight: 500;
  }

  /* Draw animation on hover */
  .washi-label.is-hovered .main-line {
    stroke-dasharray: 100;
    animation: sketch-draw 0.4s ease-out;
  }

  @keyframes sketch-draw {
    from { stroke-dashoffset: 100; }
    to { stroke-dashoffset: 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    .washi-label.is-hovered .main-line {
      animation: none;
    }
  }
</style>
