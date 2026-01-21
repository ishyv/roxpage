<script lang="ts">
  /**
   * PlayingCardFrame – A reusable component that wraps content (like images)
   * in a blackjack-style playing card aesthetic.
   */
  export type Suit = "spade" | "heart" | "diamond" | "club";
  export type Rank = "A" | "K" | "Q" | "J" | string;
  export type Variant = "clean" | "casino" | "vintage";

  interface Props {
    rank?: Rank;
    suit?: Suit;
    variant?: Variant;
    showCorners?: boolean;
    gloss?: boolean;
    class?: string;
    children?: any;
  }

  let {
    rank = "A",
    suit = "spade",
    variant = "casino",
    showCorners = true,
    gloss = false,
    class: className = "",
    children
  }: Props = $props();

  // Suit icons as simple SVGs
  const SUIT_ICONS = {
    spade: "M12 2C12 2 4.5 10 4.5 14.5C4.5 17 6.5 19 9 19C9.5 19 10 18.9 10.5 18.7V21H13.5V18.7C14 18.9 14.5 19 15 19C17.5 19 19.5 17 19.5 14.5C19.5 10 12 2 12 2Z",
    heart: "M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z",
    diamond: "M12 2L4.5 12L12 22L19.5 12L12 2Z",
    club: "M12 2C10.5 2 9 3.5 9 5C9 5.8 9.4 6.6 10 7.2C8.3 7.8 7 9.4 7 11.2C7 13.6 8.9 15.5 11.2 15.5V18H9V21L15 21V18H12.8V15.5C15.1 15.5 17 13.6 17 11.2C17 9.4 15.7 7.8 14 7.2C14.6 6.6 15 5.8 15 5C15 3.5 13.5 2 12 2Z"
  };

  const isRed = $derived(suit === "heart" || suit === "diamond");
</script>

<div 
  class="playing-card-frame {variant} {className}" 
  class:red-suit={isRed}
  data-rank={rank}
  data-suit={suit}
>
  <!-- Card Chrome: pseudo-structure -->
  <div class="card-inner-border"></div>
  
  {#if showCorners}
    <div class="card-corner corner-tl">
      <span class="rank">{rank}</span>
      <svg viewBox="0 0 24 24" class="suit-icon"><path d={SUIT_ICONS[suit]} /></svg>
    </div>
    <div class="card-corner corner-br">
      <span class="rank">{rank}</span>
      <svg viewBox="0 0 24 24" class="suit-icon"><path d={SUIT_ICONS[suit]} /></svg>
    </div>
  {/if}

  <div class="card-content-area">
    {@render children?.()}
  </div>

  {#if gloss}
    <div class="photo-gloss"></div>
  {/if}

  <div class="card-stock-texture"></div>
  <div class="print-mark"></div>
</div>

<style>
  .playing-card-frame {
    position: relative;
    width: 100%;
    height: 100%;
    background: #fdfdfb; /* Crisp card stock */
    border: 1px solid rgba(0, 0, 0, 0.12);
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    overflow: hidden;
    box-shadow: 
      0 1px 3px rgba(0,0,0,0.1),
      0 4px 8px rgba(0,0,0,0.05);
    user-select: none;
  }

  /* Specular gloss sweep */
  .photo-gloss {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      105deg,
      transparent 20%,
      rgba(255, 255, 255, 0.08) 45%,
      rgba(255, 255, 255, 0.12) 50%,
      rgba(255, 255, 255, 0.08) 55%,
      transparent 80%
    );
    transform: translateX(-100%) skewX(-15deg);
    z-index: 10;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.3s ease;
  }

  :global(.portrait-stack:hover) .photo-gloss {
    opacity: 1;
    animation: gloss-sweep 1.2s cubic-bezier(0.4, 0, 0.2, 1) forwards;
  }

  @keyframes gloss-sweep {
    0% { transform: translateX(-150%) skewX(-15deg); }
    100% { transform: translateX(150%) skewX(-15deg); }
  }

  @media (prefers-reduced-motion: reduce) {
    .photo-gloss {
      display: none !important;
    }
  }

  /* Variant Specifics */
  .vintage {
    background: #f4efdf;
    filter: sepia(0.1);
  }

  .casino {
    background: #ffffff;
  }

  /* Inner margin pseudo-border */
  .card-inner-border {
    position: absolute;
    inset: 8px;
    border: 1px solid rgba(0, 0, 0, 0.03);
    border-radius: 8px;
    pointer-events: none;
    z-index: 1;
  }

  /* Card Stock Texture */
  .card-stock-texture {
    position: absolute;
    inset: 0;
    opacity: 0.05;
    pointer-events: none;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
    z-index: 0;
  }

  /* Content area holds the portrait */
  .card-content-area {
    position: relative;
    flex: 1;
    margin: 32px 14px;
    z-index: 2;
    background: rgba(0, 0, 0, 0.02);
    border-radius: 4px;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: inset 0 0 10px rgba(0,0,0,0.02);
  }

  /* Corners Indices */
  .card-corner {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    z-index: 3;
    padding: 6px;
    line-height: 1;
  }

  .corner-tl {
    top: 4px;
    left: 4px;
  }

  .corner-br {
    bottom: 4px;
    right: 4px;
    transform: rotate(180deg);
  }

  .rank {
    font-family: serif;
    font-weight: 700;
    font-size: 0.85rem;
    color: var(--card-ink, #1a1a1a);
  }

  .suit-icon {
    width: 10px;
    height: 10px;
    fill: var(--card-ink, #1a1a1a);
  }

  .red-suit {
    --card-ink: #b32d2d;
  }

  /* Print mark dot */
  .print-mark {
    position: absolute;
    bottom: 4px;
    left: 4px;
    width: 2px;
    height: 2px;
    border-radius: 50%;
    background: rgba(0,0,0,0.1);
    z-index: 1;
  }

  /* Mobile scaling */
  @media (max-width: 768px) {
    .playing-card-frame {
      border-radius: 8px;
    }
    .rank {
      font-size: 0.7rem;
    }
    .suit-icon {
      width: 8px;
      height: 8px;
    }
    .card-content-area {
      margin: 24px 10px;
    }
  }
</style>
