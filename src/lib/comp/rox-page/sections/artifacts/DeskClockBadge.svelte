<script lang="ts">
  import { reveal } from "$lib/motion/reveal";
  import { onMount } from "svelte";

  interface Props {
    stat?: string;
    label?: string;
    delay?: number;
    class?: string;
  }

  let { 
    stat = "~2.1",
    label = "/ year",
    delay = 0,
    class: className = "" 
  }: Props = $props();

  let secondHandRotation = $state(0);
  let prefersReducedMotion = $state(false);
  let isHovered = $state(false);
  let isPressed = $state(false);
  let tickSpeed = $state(1000); // ms between ticks

  onMount(() => {
    prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    
    if (!prefersReducedMotion) {
      // Dynamic tick speed based on hover state
      let interval: ReturnType<typeof setInterval>;
      
      const startTicking = () => {
        clearInterval(interval);
        interval = setInterval(() => {
          secondHandRotation = (secondHandRotation + 6) % 360;
        }, tickSpeed);
      };
      
      startTicking();
      
      // Watch for tick speed changes
      $effect(() => {
        startTicking();
      });
      
      return () => clearInterval(interval);
    }
  });

  // Speed up ticking on hover
  $effect(() => {
    tickSpeed = isHovered ? 100 : 1000;
  });
</script>

<div 
  class="desk-clock-artifact {className}"
  class:is-hovered={isHovered}
  class:is-pressed={isPressed}
  use:reveal={{ delay, y: 12, scale: 0.92 }}
  role="presentation"
  onmouseenter={() => isHovered = true}
  onmouseleave={() => { isHovered = false; isPressed = false; }}
  onmousedown={() => isPressed = true}
  onmouseup={() => isPressed = false}
  ontouchstart={() => isPressed = true}
  ontouchend={() => isPressed = false}
>
  <!-- Accessible label for screen readers -->
  <span class="sr-only">Desk clock showing stream frequency: {stat} {label}</span>
  
  <!-- Clock SVG - Pencil Sketch Style -->
  <svg 
    class="clock-svg" 
    viewBox="0 0 100 100" 
    aria-hidden="true"
  >
    <!-- Ghost under-sketch - construction circles -->
    <circle class="sketch-ghost" cx="50" cy="50" r="44" />
    <circle class="sketch-ghost" cx="50" cy="50" r="38" />
    
    <!-- Main clock rim - hand-drawn wobbly circle -->
    <path 
      class="sketch-main clock-rim"
      d="M50 6
         C72 6, 94 28, 94 50
         C94 72, 72 94, 50 94
         C28 94, 6 72, 6 50
         C6 28, 28 6, 50 6Z"
    />
    
    <!-- Second pass for thickness -->
    <path 
      class="sketch-pass-2"
      d="M50 8
         C71 8, 92 29, 92 50
         C92 71, 71 92, 50 92"
    />
    
    <!-- Inner rim - lighter -->
    <path 
      class="sketch-soft"
      d="M50 12
         C68 12, 88 32, 88 50
         C88 68, 68 88, 50 88
         C32 88, 12 68, 12 50
         C12 32, 32 12, 50 12Z"
    />
    
    <!-- Tick marks - sketched -->
    <g class="sketch-ticks">
      <!-- 12 o'clock -->
      <line x1="50" y1="16" x2="50" y2="22" />
      <!-- 3 o'clock -->
      <line x1="84" y1="50" x2="78" y2="50" />
      <!-- 6 o'clock -->
      <line x1="50" y1="84" x2="50" y2="78" />
      <!-- 9 o'clock -->
      <line x1="16" y1="50" x2="22" y2="50" />
      <!-- Minor ticks -->
      <line x1="67" y1="20" x2="64" y2="24" />
      <line x1="80" y1="33" x2="76" y2="36" />
      <line x1="80" y1="67" x2="76" y2="64" />
      <line x1="67" y1="80" x2="64" y2="76" />
      <line x1="33" y1="80" x2="36" y2="76" />
      <line x1="20" y1="67" x2="24" y2="64" />
      <line x1="20" y1="33" x2="24" y2="36" />
      <line x1="33" y1="20" x2="36" y2="24" />
    </g>
    
    <!-- Clock hands - sketched lines -->
    <g class="sketch-hands">
      <!-- Hour hand (static) -->
      <line class="hand-hour" x1="50" y1="50" x2="50" y2="32" transform="rotate(120 50 50)" />
      <!-- Minute hand (static) -->
      <line class="hand-minute" x1="50" y1="50" x2="50" y2="26" transform="rotate(240 50 50)" />
      <!-- Second hand (animated) -->
      <line 
        class="hand-second" 
        x1="50" y1="50" x2="50" y2="20"
        transform="rotate({secondHandRotation} 50 50)"
      />
      <!-- Center dot - scribbly -->
      <circle class="center-dot" cx="50" cy="50" r="3" />
      <path class="center-scribble" d="M48 50 Q50 48, 52 50 Q50 52, 48 50" />
    </g>
    
    <!-- Stat display background - light sketch box -->
    <rect 
      class="stat-bg" 
      x="28" y="54" 
      width="44" height="20" 
      rx="2"
    />
    
    <!-- Motion lines on hover -->
    <g class="motion-lines">
      <path d="M4 45 Q1 48, 4 52" />
      <path d="M2 48 Q-1 50, 2 53" />
      <path d="M96 45 Q99 48, 96 52" />
      <path d="M98 48 Q101 50, 98 53" />
    </g>
    
    <!-- Glass glare sketch -->
    <path 
      class="sketch-glare"
      d="M30 20 Q40 15, 50 18 Q45 25, 35 25 Q30 24, 30 20"
    />
  </svg>
  
  <!-- Stat display overlay (HTML for cleaner text) -->
  <div class="stat-overlay">
    <span class="stat-value font-sans">{stat}</span>
    <span class="stat-label font-sans">{label}</span>
  </div>
  
  <!-- Small "STREAMS" label plate -->
  <div class="label-plate">
    <span class="plate-text font-sans">STREAMS</span>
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

  .desk-clock-artifact {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    cursor: default;
    transition: transform var(--transition-bounce);
  }

  .desk-clock-artifact.is-hovered {
    transform: translateY(-2px) scale(1.02);
  }

  @media (prefers-reduced-motion: reduce) {
    .desk-clock-artifact.is-hovered {
      transform: none;
    }
  }

  /* Click/press effect */
  .desk-clock-artifact.is-pressed {
    transform: scale(0.95);
  }

  /* Sketch base styles */
  .sketch-ghost {
    fill: none;
    stroke: var(--sketch-stroke-faint);
    stroke-width: 0.6;
    opacity: 0.15;
    stroke-dasharray: 4 3;
  }

  .sketch-main {
    fill: none;
    stroke: var(--sketch-stroke);
    stroke-width: 1.8;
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
    stroke-width: 0.8;
    stroke-linecap: round;
    opacity: 0.4;
  }

  .sketch-ticks line {
    stroke: var(--sketch-stroke);
    stroke-width: 1.2;
    stroke-linecap: round;
    opacity: 0.6;
  }

  .sketch-hands .hand-hour {
    stroke: var(--sketch-stroke);
    stroke-width: 2.5;
    stroke-linecap: round;
    opacity: 0.7;
  }

  .sketch-hands .hand-minute {
    stroke: var(--sketch-stroke);
    stroke-width: 1.8;
    stroke-linecap: round;
    opacity: 0.6;
  }

  .sketch-hands .hand-second {
    stroke: var(--sketch-stroke-soft);
    stroke-width: 1;
    stroke-linecap: round;
    opacity: 0.5;
    transition: transform 0.1s linear;
  }

  @media (prefers-reduced-motion: reduce) {
    .sketch-hands .hand-second {
      transition: none;
    }
  }

  .sketch-hands .center-dot {
    fill: none;
    stroke: var(--sketch-stroke);
    stroke-width: 1.5;
    opacity: 0.8;
  }

  .sketch-hands .center-scribble {
    fill: none;
    stroke: var(--sketch-stroke-soft);
    stroke-width: 0.8;
    opacity: 0.5;
  }

  .stat-bg {
    fill: none;
    stroke: var(--sketch-stroke-faint);
    stroke-width: 0.6;
    stroke-dasharray: 3 2;
    opacity: 0.3;
  }

  .sketch-glare {
    fill: none;
    stroke: var(--sketch-stroke-faint);
    stroke-width: 0.6;
    opacity: 0.25;
  }

  .motion-lines path {
    fill: none;
    stroke: var(--sketch-stroke-faint);
    stroke-width: 0.8;
    stroke-linecap: round;
    opacity: 0;
    stroke-dasharray: 15;
    stroke-dashoffset: 15;
    transition: opacity 0.3s ease, stroke-dashoffset 0.4s ease;
  }

  /* Hover effects */
  .desk-clock-artifact.is-hovered .sketch-main {
    opacity: 1;
    stroke: #3a3a42;
    transition: opacity 0.2s ease, stroke 0.2s ease;
  }

  .desk-clock-artifact.is-hovered .motion-lines path {
    opacity: 0.5;
    stroke-dashoffset: 0;
  }

  .clock-svg {
    width: 90px;
    height: 90px;
  }

  /* Stat overlay positioned over SVG */
  .stat-overlay {
    position: absolute;
    top: 52%;
    left: 50%;
    transform: translate(-50%, -20%);
    display: flex;
    flex-direction: column;
    align-items: center;
    pointer-events: none;
  }

  .stat-value {
    font-size: 1.1rem;
    font-weight: 700;
    color: var(--color-ink);
    line-height: 1;
  }

  .stat-label {
    font-size: 0.55rem;
    font-weight: 500;
    color: var(--color-ink-muted);
    text-transform: lowercase;
  }

  .label-plate {
    padding: 0.2rem 0.6rem;
    background: var(--color-paper-edge);
    border: 1px solid var(--color-border);
    border-radius: 2px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  }

  .plate-text {
    font-size: 0.55rem;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--color-ink-muted);
  }
</style>
