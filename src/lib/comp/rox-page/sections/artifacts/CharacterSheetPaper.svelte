<script lang="ts">
  import { reveal } from "$lib/motion/reveal";
  import { SketchLine, MarginNote } from "$lib/effects";

  interface Props {
    title?: string;
    content?: string;
    marginNote?: string;
    delay?: number;
    class?: string;
  }

  let { 
    title = "ABOUT",
    content = "No words can describe this elitist, degenerate, award-winning yapper. Luckily, the streams can.",
    marginNote = "(brb drawing)",
    delay = 0,
    class: className = "" 
  }: Props = $props();

  let isHovered = $state(false);
  let isPressed = $state(false);
</script>

<div 
  class="character-sheet-paper {className}"
  class:is-hovered={isHovered}
  class:is-pressed={isPressed}
  use:reveal={{ delay, y: 20, scale: 0.95 }}
  role="presentation"
  onmouseenter={() => isHovered = true}
  onmouseleave={() => { isHovered = false; isPressed = false; }}
  onmousedown={() => isPressed = true}
  onmouseup={() => isPressed = false}
  ontouchstart={() => isPressed = true}
  ontouchend={() => isPressed = false}
>
  <!-- Binder holes -->
  <div class="binder-holes" aria-hidden="true">
    <div class="hole"></div>
    <div class="hole"></div>
    <div class="hole"></div>
  </div>
  
  <!-- Paper margin line -->
  <div class="margin-line" aria-hidden="true"></div>
  
  <!-- Ruled lines background -->
  <div class="ruled-lines" aria-hidden="true"></div>
  
  <!-- Paper content -->
  <div class="paper-content">
    <!-- Header stamp -->
    <div class="header-stamp">
      <span class="stamp-text font-sans">{title}</span>
      <SketchLine mode="underline" delay={delay + 200} color="var(--color-ink-muted)" />
    </div>
    
    <!-- Main text content -->
    <p class="main-text font-sans">{content}</p>
    
    <!-- Margin note -->
    {#if marginNote}
      <div class="margin-note-wrapper">
        <MarginNote text={marginNote} position="bottom-right" delay={delay + 400} />
      </div>
    {/if}
  </div>
  
  <!-- Folded corner effect -->
  <div class="folded-corner" aria-hidden="true">
    <div class="corner-shadow"></div>
  </div>
  
  <!-- Subtle paper crease -->
  <div class="paper-crease" aria-hidden="true"></div>
  
  <!-- Tape piece at top -->
  <div class="tape-piece" aria-hidden="true"></div>
</div>

<style>
  .character-sheet-paper {
    position: relative;
    width: 100%;
    max-width: 340px;
    min-height: 200px;
    padding: 1.5rem 1.5rem 1.5rem 3.5rem;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 2px;
    box-shadow: 
      var(--shadow-page),
      0 0 0 1px rgba(0, 0, 0, 0.02);
    transition: transform var(--transition-bounce), box-shadow var(--transition-smooth);
    overflow: hidden;
  }

  .character-sheet-paper.is-hovered {
    transform: translateY(-4px) rotate(0.5deg);
    box-shadow: 
      0 12px 32px rgba(0, 0, 0, 0.12),
      0 4px 8px rgba(0, 0, 0, 0.08);
  }

  /* Corner peel animation on hover */
  .character-sheet-paper.is-hovered .folded-corner {
    animation: corner-peel 0.4s ease-out forwards;
  }

  /* Tape lift on hover */
  .character-sheet-paper.is-hovered .tape-piece {
    animation: tape-lift 0.3s ease-out forwards;
  }

  @keyframes corner-peel {
    0% {
      width: 24px;
      height: 24px;
    }
    100% {
      width: 36px;
      height: 36px;
    }
  }

  @keyframes tape-lift {
    0% {
      transform: translateX(-50%) rotate(-1deg);
    }
    50% {
      transform: translateX(-50%) rotate(-3deg) translateY(-2px);
    }
    100% {
      transform: translateX(-50%) rotate(-2deg) translateY(-1px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .character-sheet-paper.is-hovered {
      transform: none;
      box-shadow: var(--shadow-lift);
    }
    .character-sheet-paper.is-hovered .folded-corner,
    .character-sheet-paper.is-hovered .tape-piece {
      animation: none;
    }
  }

  /* Click/press effect - paper press down */
  .character-sheet-paper.is-pressed {
    transform: scale(0.98) rotate(0deg);
    box-shadow: 
      0 2px 4px rgba(0, 0, 0, 0.08),
      0 1px 2px rgba(0, 0, 0, 0.04);
  }

  .character-sheet-paper.is-pressed .folded-corner {
    animation: none;
    width: 20px;
    height: 20px;
  }

  /* Binder holes */
  .binder-holes {
    position: absolute;
    left: 12px;
    top: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-evenly;
    padding: 1.5rem 0;
    pointer-events: none;
  }

  .hole {
    width: 8px;
    height: 8px;
    background: var(--color-paper-dark);
    border: 1px solid var(--color-border);
    border-radius: 50%;
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.1);
  }

  /* Margin line */
  .margin-line {
    position: absolute;
    left: 2.75rem;
    top: 0;
    bottom: 0;
    width: 1px;
    background: var(--color-margin-red-soft);
    opacity: 0.6;
    pointer-events: none;
  }

  /* Ruled lines */
  .ruled-lines {
    position: absolute;
    inset: 0;
    background-image: repeating-linear-gradient(
      to bottom,
      transparent 0px,
      transparent 27px,
      var(--color-rule-blue-soft) 27px,
      var(--color-rule-blue-soft) 28px
    );
    background-size: 100% var(--notebook-line-height, 28px);
    opacity: 0.5;
    pointer-events: none;
  }

  /* Paper content */
  .paper-content {
    position: relative;
    z-index: 2;
  }

  .header-stamp {
    display: inline-block;
    position: relative;
    margin-bottom: 1rem;
  }

  .stamp-text {
    display: inline-block;
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--color-ink);
    padding: 0.25rem 0.5rem;
    border: 2px solid var(--color-ink);
    border-radius: 2px;
    opacity: 0.7;
    transform: rotate(-2deg);
  }

  .main-text {
    font-size: 0.9rem;
    line-height: 1.7;
    color: var(--color-ink);
    margin: 0;
  }

  .margin-note-wrapper {
    position: absolute;
    bottom: -0.5rem;
    right: 0;
  }

  /* Folded corner */
  .folded-corner {
    position: absolute;
    bottom: 0;
    right: 0;
    width: 24px;
    height: 24px;
    background: linear-gradient(
      135deg,
      transparent 50%,
      var(--color-paper-edge) 50%
    );
    pointer-events: none;
  }

  .corner-shadow {
    position: absolute;
    bottom: 0;
    right: 0;
    width: 24px;
    height: 24px;
    background: linear-gradient(
      135deg,
      rgba(0, 0, 0, 0.04) 50%,
      transparent 50%
    );
    transform: translate(-2px, -2px);
  }

  /* Paper crease */
  .paper-crease {
    position: absolute;
    top: 40%;
    left: 0;
    right: 0;
    height: 1px;
    background: linear-gradient(
      90deg,
      transparent 0%,
      rgba(0, 0, 0, 0.02) 20%,
      rgba(0, 0, 0, 0.03) 50%,
      rgba(0, 0, 0, 0.02) 80%,
      transparent 100%
    );
    pointer-events: none;
  }

  /* Tape piece */
  .tape-piece {
    position: absolute;
    top: -4px;
    left: 50%;
    transform: translateX(-50%) rotate(-1deg);
    width: 60px;
    height: 16px;
    background: rgba(255, 255, 240, 0.7);
    border: 1px solid rgba(0, 0, 0, 0.05);
    border-radius: 1px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
    pointer-events: none;
  }

  .tape-piece::before {
    content: '';
    position: absolute;
    inset: 2px;
    background: repeating-linear-gradient(
      90deg,
      transparent 0px,
      transparent 4px,
      rgba(0, 0, 0, 0.02) 4px,
      rgba(0, 0, 0, 0.02) 5px
    );
  }

  /* Responsive */
  @media (max-width: 768px) {
    .character-sheet-paper {
      max-width: 100%;
      padding: 1.25rem 1.25rem 1.25rem 3rem;
    }

    .main-text {
      font-size: 0.85rem;
    }
  }
</style>
