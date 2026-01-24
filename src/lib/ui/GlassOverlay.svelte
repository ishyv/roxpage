<!--
  GlassOverlay.svelte
  
  A subtle glass/cracked glass overlay effect for picture frames.
  CSS + SVG based - no heavy textures.
  Respects prefers-reduced-motion.
-->
<script lang="ts">
  import { browser } from '$app/environment';

  interface Props {
    /** Show subtle crack pattern */
    showCracks?: boolean;
    /** Glass highlight intensity (0-1) */
    intensity?: number;
    /** Optional shimmer animation */
    shimmer?: boolean;
    /** Additional CSS class */
    class?: string;
  }

  let { 
    showCracks = true,
    intensity = 0.4,
    shimmer = true,
    class: className = ''
  }: Props = $props();

  // Check for reduced motion preference
  let prefersReducedMotion = $state(false);
  
  $effect(() => {
    if (browser) {
      prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  });
</script>

<div 
  class="glass-overlay {className}"
  class:has-shimmer={shimmer && !prefersReducedMotion}
  style="--intensity: {intensity}"
  aria-hidden="true"
>
  <!-- Glass highlight gradient -->
  <div class="glass-highlight"></div>
  
  <!-- Subtle light refraction -->
  <div class="glass-refraction"></div>
  
  {#if showCracks}
    <!-- Cracked glass SVG pattern - very subtle -->
    <svg class="glass-cracks" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
      <defs>
        <filter id="crack-blur">
          <feGaussianBlur stdDeviation="0.3" />
        </filter>
      </defs>
      
      <!-- Main crack lines - radiating from corner -->
      <g filter="url(#crack-blur)" opacity="0.12">
        <!-- Primary fracture -->
        <path 
          d="M 380 20 
             Q 350 45 320 60
             L 290 85
             Q 270 100 245 105
             L 200 115" 
          fill="none" 
          stroke="rgba(0,0,0,0.4)" 
          stroke-width="0.8"
        />
        <!-- Secondary branches -->
        <path 
          d="M 320 60 
             Q 310 75 315 95
             L 310 120" 
          fill="none" 
          stroke="rgba(0,0,0,0.3)" 
          stroke-width="0.5"
        />
        <path 
          d="M 245 105 
             Q 230 115 235 140
             L 228 165" 
          fill="none" 
          stroke="rgba(0,0,0,0.25)" 
          stroke-width="0.4"
        />
        <!-- Tertiary hairline fractures -->
        <path 
          d="M 350 45 L 360 65" 
          fill="none" 
          stroke="rgba(0,0,0,0.2)" 
          stroke-width="0.3"
        />
        <path 
          d="M 270 100 L 265 85 Q 258 78 250 82" 
          fill="none" 
          stroke="rgba(0,0,0,0.15)" 
          stroke-width="0.3"
        />
      </g>
      
      <!-- Light catch on crack edges -->
      <g opacity="0.06">
        <path 
          d="M 381 21 
             Q 351 46 321 61" 
          fill="none" 
          stroke="rgba(255,255,255,0.8)" 
          stroke-width="0.5"
        />
      </g>
    </svg>
  {/if}
  
  <!-- Shimmer effect -->
  {#if shimmer && !prefersReducedMotion}
    <div class="glass-shimmer"></div>
  {/if}
</div>

<style>
  .glass-overlay {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 1;
    overflow: hidden;
    border-radius: inherit;
    
    /* Frosted glass effect */
    backdrop-filter: blur(3px) saturate(1.2);
    -webkit-backdrop-filter: blur(6px) saturate(1.2);
    background: rgba(255, 255, 255, calc(0.15 * var(--intensity)));
  }

  /* Glass highlight - diagonal light catch */
  .glass-highlight {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      135deg,
      rgba(255, 255, 255, calc(0.08 * var(--intensity))) 0%,
      transparent 30%,
      transparent 60%,
      rgba(255, 255, 255, calc(0.04 * var(--intensity))) 80%,
      rgba(255, 255, 255, calc(0.06 * var(--intensity))) 100%
    );
  }

  /* Subtle light refraction bands */
  .glass-refraction {
    position: absolute;
    inset: 0;
    background: 
      linear-gradient(
        175deg,
        transparent 0%,
        transparent 45%,
        rgba(255, 255, 255, calc(0.03 * var(--intensity))) 47%,
        rgba(255, 255, 255, calc(0.05 * var(--intensity))) 50%,
        rgba(255, 255, 255, calc(0.03 * var(--intensity))) 53%,
        transparent 55%,
        transparent 100%
      );
  }

  /* Crack pattern SVG */
  .glass-cracks {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: calc(0.8 * var(--intensity));
  }

  /* Shimmer animation - subtle moving highlight */
  .glass-shimmer {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      110deg,
      transparent 0%,
      transparent 40%,
      rgba(255, 255, 255, 0.04) 45%,
      rgba(255, 255, 255, 0.08) 50%,
      rgba(255, 255, 255, 0.04) 55%,
      transparent 60%,
      transparent 100%
    );
    transform: translateX(-150%);
    animation: shimmer-sweep 12s ease-in-out infinite;
    animation-delay: 2s;
  }

  @keyframes shimmer-sweep {
    0%, 85% {
      transform: translateX(-150%);
    }
    100% {
      transform: translateX(150%);
    }
  }

  /* Disable shimmer animation for reduced motion */
  @media (prefers-reduced-motion: reduce) {
    .glass-shimmer {
      display: none;
    }
  }
</style>
