<script lang="ts">
  import { reveal } from "$lib/motion/reveal";

  interface Props {
    title?: string;
    subtitle?: string;
    delay?: number;
    class?: string;
  }

  let { 
    title = "BL/Fujo",
    subtitle = "Certified enthusiast. ∞ chapters read.",
    delay = 0,
    class: className = "" 
  }: Props = $props();

  let isHovered = $state(false);
  let isPressed = $state(false);
</script>

<div 
  class="fujo-badge-artifact {className}"
  class:is-hovered={isHovered}
  class:is-pressed={isPressed}
  use:reveal={{ delay, y: 12, scale: 0.9 }}
  role="presentation"
  onmouseenter={() => isHovered = true}
  onmouseleave={() => { isHovered = false; isPressed = false; }}
  onmousedown={() => isPressed = true}
  onmouseup={() => isPressed = false}
  ontouchstart={() => isPressed = true}
  ontouchend={() => isPressed = false}
>
  <!-- Accessible label for screen readers -->
  <span class="sr-only">{title}: {subtitle}</span>
  <!-- Badge body - enamel pin style -->
  <div class="badge-body">
    <!-- Outer ring -->
    <div class="badge-ring">
      <!-- Inner face -->
      <div class="badge-face">
        <!-- Book/heart hybrid icon -->
        <svg class="badge-icon" viewBox="0 0 40 40" aria-hidden="true">
          <!-- Open book shape -->
          <path 
            d="M8 10 L8 32 Q20 28, 20 32 Q20 28, 32 32 L32 10 Q20 14, 20 10 Q20 14, 8 10 Z"
            fill="var(--color-paper)"
            stroke="var(--color-ink-muted)"
            stroke-width="1"
          />
          <!-- Heart on book -->
          <path 
            d="M20 24
               C16 20, 13 18, 13 15
               C13 12, 16 11, 18 11
               C19 11, 20 12, 20 13
               C20 12, 21 11, 22 11
               C24 11, 27 12, 27 15
               C27 18, 24 20, 20 24Z"
            fill="var(--color-postit-pink)"
            stroke="var(--color-accent-coral)"
            stroke-width="0.8"
          />
          <!-- Page lines -->
          <line x1="11" y1="16" x2="17" y2="17" stroke="var(--color-ink-faint)" stroke-width="0.5" />
          <line x1="11" y1="19" x2="16" y2="20" stroke="var(--color-ink-faint)" stroke-width="0.5" />
          <line x1="23" y1="17" x2="29" y2="16" stroke="var(--color-ink-faint)" stroke-width="0.5" />
          <line x1="24" y1="20" x2="29" y2="19" stroke="var(--color-ink-faint)" stroke-width="0.5" />
        </svg>
        
        <!-- Badge title -->
        <span class="badge-title font-sans">{title}</span>
      </div>
    </div>
    
    <!-- Pin back reflection -->
    <div class="pin-reflection" aria-hidden="true"></div>
    
    <!-- Shine sweep overlay -->
    <div class="shine-sweep" aria-hidden="true"></div>
  </div>
  
  <!-- Subtitle ribbon -->
  <div class="subtitle-ribbon">
    <span class="subtitle-text font-sans">{subtitle}</span>
  </div>
</div>

<style>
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

  .fujo-badge-artifact {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    cursor: default;
    transition: transform var(--transition-bounce);
  }

  .fujo-badge-artifact.is-hovered {
    transform: translateY(-2px) rotate(-2deg);
  }

  .fujo-badge-artifact.is-hovered .badge-body {
    filter: drop-shadow(2px 6px 8px rgba(0, 0, 0, 0.15));
    animation: badge-wobble 0.5s ease-out;
  }

  .fujo-badge-artifact.is-hovered .pin-reflection {
    opacity: 0.6;
  }

  .fujo-badge-artifact.is-hovered .shine-sweep {
    animation: shine-sweep 0.6s ease-out forwards;
  }

  .fujo-badge-artifact.is-hovered .badge-ring {
    background: linear-gradient(
      145deg,
      #A99BC8 0%,
      var(--color-accent-lavender) 50%,
      #8E7EB3 100%
    );
  }

  @keyframes badge-wobble {
    0%, 100% { transform: rotate(0deg); }
    20% { transform: rotate(-4deg); }
    40% { transform: rotate(3deg); }
    60% { transform: rotate(-2deg); }
    80% { transform: rotate(1deg); }
  }

  @keyframes shine-sweep {
    0% {
      left: -30px;
      opacity: 0;
    }
    30% {
      opacity: 0.8;
    }
    100% {
      left: 80px;
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .fujo-badge-artifact.is-hovered {
      transform: none;
    }
    .fujo-badge-artifact.is-hovered .badge-body,
    .fujo-badge-artifact.is-hovered .shine-sweep {
      animation: none;
    }
  }

  /* Click/press effect - pin push */
  .fujo-badge-artifact.is-pressed {
    transform: scale(0.9) rotate(0deg);
  }

  .fujo-badge-artifact.is-pressed .badge-body {
    filter: drop-shadow(1px 2px 3px rgba(0, 0, 0, 0.1));
    animation: none;
  }

  .fujo-badge-artifact.is-pressed .badge-ring {
    box-shadow: 
      inset 0 2px 4px rgba(0, 0, 0, 0.15),
      inset 0 -1px 0 rgba(255, 255, 255, 0.2);
  }

  .badge-body {
    position: relative;
    filter: drop-shadow(2px 3px 5px rgba(0, 0, 0, 0.12));
    transition: filter var(--transition-smooth);
  }

  .badge-ring {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: linear-gradient(
      145deg,
      var(--color-accent-lavender) 0%,
      #8E7EB3 100%
    );
    padding: 4px;
    box-shadow: 
      inset 0 1px 0 rgba(255, 255, 255, 0.4),
      inset 0 -1px 0 rgba(0, 0, 0, 0.1);
  }

  .badge-face {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background: var(--color-paper);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.125rem;
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.08);
  }

  .badge-icon {
    width: 32px;
    height: 32px;
  }

  .badge-title {
    font-size: 0.55rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-ink);
    opacity: 0.8;
  }

  .pin-reflection {
    position: absolute;
    top: 6px;
    left: 12px;
    width: 20px;
    height: 12px;
    background: linear-gradient(
      135deg,
      rgba(255, 255, 255, 0.6) 0%,
      rgba(255, 255, 255, 0) 100%
    );
    border-radius: 50%;
    opacity: 0.3;
    transition: opacity var(--transition-smooth);
    pointer-events: none;
  }

  .shine-sweep {
    position: absolute;
    top: 0;
    left: -30px;
    width: 20px;
    height: 100%;
    background: linear-gradient(
      90deg,
      transparent 0%,
      rgba(255, 255, 255, 0.6) 50%,
      transparent 100%
    );
    transform: skewX(-15deg);
    pointer-events: none;
    opacity: 0;
  }

  .subtitle-ribbon {
    padding: 0.25rem 0.625rem;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 2px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
    max-width: 140px;
    text-align: center;
  }

  .subtitle-text {
    font-size: 0.6rem;
    font-weight: 500;
    color: var(--color-ink-soft);
    line-height: 1.4;
  }
</style>
