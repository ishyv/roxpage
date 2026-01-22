<script lang="ts">
  import { reveal } from "$lib/motion/reveal";

  interface Props {
    text?: string;
    delay?: number;
    class?: string;
  }

  let { 
    text = "Give me a million dollars.", 
    delay = 0,
    class: className = "" 
  }: Props = $props();

  let isHovered = $state(false);
  let isPressed = $state(false);
</script>

<div 
  class="money-bag-artifact {className}"
  class:is-hovered={isHovered}
  class:is-pressed={isPressed}
  use:reveal={{ delay, y: 15, scale: 0.9 }}
  role="presentation"
  onmouseenter={() => isHovered = true}
  onmouseleave={() => { isHovered = false; isPressed = false; }}
  onmousedown={() => isPressed = true}
  onmouseup={() => isPressed = false}
  ontouchstart={() => isPressed = true}
  ontouchend={() => isPressed = false}
>
  <!-- Accessible label for screen readers -->
  <span class="sr-only">Money bag illustration with text: {text}</span>
  
  <!-- SVG Money Bag - Pencil Sketch Style -->
  <svg 
    class="money-bag-svg sketch-hover" 
    viewBox="0 0 80 100" 
    aria-hidden="true"
  >
    <defs>
      <!-- Pencil texture filter -->
      <filter id="pencil-rough" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="5" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.5" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
    
    <!-- Ghost construction line - light under-sketch -->
    <path 
      class="sketch-ghost"
      d="M15 55 
         C12 65, 12 78, 20 88 
         C28 96, 52 96, 60 88 
         C68 78, 68 65, 65 55
         C62 48, 58 45, 55 42
         L25 42
         C22 45, 18 48, 15 55Z"
    />
    
    <!-- Main bag outline - hand-drawn feel with slight offset -->
    <path 
      class="sketch-main"
      d="M16 56 
         C13 66, 13 77, 21 87 
         C29 95, 51 95, 59 87 
         C67 77, 67 66, 64 56
         C61 49, 57 46, 54 43
         L26 43
         C23 46, 19 49, 16 56Z"
    />
    
    <!-- Second pass for hand-drawn thickness variation -->
    <path 
      class="sketch-pass-2"
      d="M17 54 
         C14 64, 14 76, 22 86 
         C30 94, 50 94, 58 86"
    />
    
    <!-- Bag tie/cinch at top -->
    <path 
      class="sketch-main"
      d="M26 43 C31 39, 36 36, 41 34 C46 36, 51 39, 56 43"
    />
    
    <!-- Bag ears/gathered top -->
    <path 
      class="sketch-main"
      d="M29 34 C26 29, 33 19, 41 21 C49 19, 56 29, 53 34"
    />
    
    <!-- Tie knot - scribbly oval -->
    <ellipse class="sketch-main" cx="41" cy="36" rx="6" ry="3" />
    <path class="sketch-soft" d="M35 36 Q38 34, 41 36 Q44 38, 47 36" />
    
    <!-- Dollar sign circle - wobbly hand-drawn circle -->
    <path 
      class="sketch-main"
      d="M40 51 
         C48 51, 54 57, 54 65 
         C54 73, 48 79, 40 79 
         C32 79, 26 73, 26 65 
         C26 57, 32 51, 40 51"
    />
    
    <!-- Dollar sign - sketched -->
    <path 
      class="sketch-dollar"
      d="M40 56 L40 74
         M35 60 C35 57, 40 56, 43 58 C46 60, 43 63, 40 65 C37 67, 34 70, 37 73 C40 75, 45 74, 45 71"
    />
    
    <!-- Hatch shading lines - crosshatch texture -->
    <g class="sketch-hatch">
      <path d="M20 62 L24 58" />
      <path d="M22 68 L26 64" />
      <path d="M21 74 L25 70" />
      <path d="M56 60 L60 56" />
      <path d="M57 66 L61 62" />
      <path d="M58 72 L62 68" />
      <path d="M32 82 L36 78" />
      <path d="M44 82 L48 78" />
    </g>
    
    <!-- Sketched coins - loose linework -->
    <g class="coin coin-1">
      <circle class="sketch-coin" cx="68" cy="85" r="5" />
      <path class="sketch-coin-detail" d="M66 85 L70 85 M68 83 L68 87" />
    </g>
    <g class="coin coin-2">
      <circle class="sketch-coin" cx="72" cy="77" r="4" />
      <path class="sketch-coin-detail" d="M70 77 L74 77" />
    </g>
    <g class="coin coin-3">
      <circle class="sketch-coin" cx="12" cy="82" r="4" />
      <path class="sketch-coin-detail" d="M10 82 L14 82" />
    </g>
    
    <!-- Sparkle stars - scribbly -->
    <path class="sparkle sketch-sparkle" d="M70 68 L71 71 L74 72 L71 73 L70 76 L69 73 L66 72 L69 71 Z" />
    <path class="sparkle sparkle-2 sketch-sparkle" d="M13 73 L14 75 L16 76 L14 77 L13 79 L12 77 L10 76 L12 75 Z" />
    
    <!-- Motion lines on hover (hidden by default) -->
    <g class="motion-lines">
      <path d="M8 50 Q5 55, 8 60" />
      <path d="M6 55 Q3 58, 6 62" />
      <path d="M72 48 Q75 53, 72 58" />
      <path d="M74 52 Q77 56, 74 60" />
    </g>
  </svg>
  
  <!-- Label ribbon below -->
  <div class="label-ribbon">
    <span class="label-text font-sans">{text}</span>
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

  .money-bag-artifact {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    cursor: default;
    transition: transform var(--transition-bounce), filter var(--transition-smooth);
  }

  .money-bag-artifact.is-hovered {
    transform: translateY(-3px) rotate(2deg);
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
    opacity: 0.5;
  }

  .sketch-dollar {
    fill: none;
    stroke: var(--sketch-stroke);
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .sketch-hatch path {
    fill: none;
    stroke: var(--sketch-stroke-faint);
    stroke-width: 0.8;
    opacity: 0.35;
  }

  .sketch-coin {
    fill: none;
    stroke: var(--sketch-stroke-soft);
    stroke-width: 1.2;
    opacity: 0.7;
  }

  .sketch-coin-detail {
    fill: none;
    stroke: var(--sketch-stroke-faint);
    stroke-width: 0.8;
    opacity: 0.5;
  }

  .sketch-sparkle {
    fill: none;
    stroke: var(--sketch-stroke);
    stroke-width: 1;
    opacity: 0.6;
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

  /* Hover effects - darken strokes and show motion lines */
  .money-bag-artifact.is-hovered .sketch-main {
    opacity: 1;
    stroke: #3a3a42;
    transition: opacity 0.2s ease, stroke 0.2s ease;
  }

  .money-bag-artifact.is-hovered .motion-lines path {
    opacity: 0.5;
    stroke-dashoffset: 0;
  }

  /* Bag shake animation on hover */
  .money-bag-artifact.is-hovered .money-bag-svg {
    animation: bag-jingle 0.4s ease-in-out;
  }

  /* Coins bounce on hover */
  .money-bag-artifact.is-hovered .coin-1 {
    animation: coin-bounce-1 0.5s ease-out;
  }
  .money-bag-artifact.is-hovered .coin-2 {
    animation: coin-bounce-2 0.5s ease-out 0.1s;
  }
  .money-bag-artifact.is-hovered .coin-3 {
    animation: coin-appear 0.4s ease-out 0.15s forwards;
  }
  .money-bag-artifact.is-hovered .sparkle-2 {
    animation: sparkle-appear 0.3s ease-out 0.2s forwards;
  }

  @keyframes bag-jingle {
    0%, 100% { transform: rotate(0deg); }
    20% { transform: rotate(-3deg) translateX(-2px); }
    40% { transform: rotate(3deg) translateX(2px); }
    60% { transform: rotate(-2deg) translateX(-1px); }
    80% { transform: rotate(1deg) translateX(1px); }
  }

  @keyframes coin-bounce-1 {
    0% { transform: translate(0, 0); }
    30% { transform: translate(2px, -8px); }
    50% { transform: translate(3px, -4px); }
    70% { transform: translate(2px, -6px); }
    100% { transform: translate(0, 0); }
  }

  @keyframes coin-bounce-2 {
    0% { transform: translate(0, 0); }
    30% { transform: translate(-2px, -10px); }
    50% { transform: translate(-1px, -5px); }
    70% { transform: translate(-2px, -7px); }
    100% { transform: translate(0, 0); }
  }

  @keyframes coin-appear {
    0% { opacity: 0; transform: translate(0, 0); }
    50% { opacity: 0.7; transform: translate(-3px, -8px); }
    100% { opacity: 0.5; transform: translate(-2px, -3px); }
  }

  @keyframes sparkle-appear {
    0% { opacity: 0; transform: scale(0); }
    50% { opacity: 0.8; transform: scale(1.2); }
    100% { opacity: 0.6; transform: scale(1); }
  }

  @media (prefers-reduced-motion: reduce) {
    .money-bag-artifact.is-hovered {
      transform: none;
    }
    .money-bag-artifact.is-hovered .money-bag-svg,
    .money-bag-artifact.is-hovered .coin-1,
    .money-bag-artifact.is-hovered .coin-2,
    .money-bag-artifact.is-hovered .coin-3,
    .money-bag-artifact.is-hovered .sparkle-2 {
      animation: none;
    }
    .money-bag-artifact.is-hovered .motion-lines path {
      stroke-dashoffset: 0;
    }
  }

  /* Click/press effect - satisfying squish */
  .money-bag-artifact.is-pressed {
    transform: scale(0.92) rotate(0deg);
  }

  .money-bag-artifact.is-pressed .money-bag-svg {
    animation: bag-squish 0.15s ease-out forwards;
  }

  @keyframes bag-squish {
    0% { transform: scale(1, 1); }
    50% { transform: scale(1.05, 0.9); }
    100% { transform: scale(1, 1); }
  }

  .money-bag-svg {
    width: 70px;
    height: 88px;
    transition: filter var(--transition-smooth);
  }

  .sparkle {
    transform-origin: center;
    animation: sparkle-pulse 2s ease-in-out infinite;
  }

  .sparkle-2 {
    opacity: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .sparkle {
      animation: none;
    }
  }

  @keyframes sparkle-pulse {
    0%, 100% { opacity: 0.3; transform: scale(0.8); }
    50% { opacity: 0.7; transform: scale(1.1); }
  }

  .label-ribbon {
    position: relative;
    padding: 0.35rem 0.75rem;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 2px;
    box-shadow: 1px 2px 4px rgba(0, 0, 0, 0.06);
    max-width: 140px;
    text-align: center;
  }

  /* Ribbon notches */
  .label-ribbon::before,
  .label-ribbon::after {
    content: '';
    position: absolute;
    top: 50%;
    width: 4px;
    height: 4px;
    background: var(--color-paper-edge);
    transform: translateY(-50%) rotate(45deg);
  }

  .label-ribbon::before {
    left: -2px;
  }

  .label-ribbon::after {
    right: -2px;
  }

  .label-text {
    font-size: 0.7rem;
    font-weight: 500;
    color: var(--color-ink-soft);
    line-height: 1.4;
  }
</style>
