<script lang="ts">
  import { prefersReducedMotion } from "$lib/effects/constants";

  interface Props {
    twitterUrl: string;
    blueskyUrl: string;
    class?: string;
  }

  let {
    twitterUrl,
    blueskyUrl,
    class: className = ""
  }: Props = $props();

  const reducedMotion = $derived(prefersReducedMotion());
</script>

<!-- 
  Rivalry artifact: A SINGLE composed "replacement moment"
  - Twitter is the old, crossed-out label underneath
  - Bluesky tape is placed OVER it as a replacement
  - Both are clickable but Bluesky is the primary target
-->
<div class="rivalry-artifact {className}" class:no-motion={reducedMotion}>
  <!-- Base layer: Corkboard/paper backing -->
  <div class="rivalry-backing" aria-hidden="true"></div>
  
  <!-- Twitter layer (underneath, crossed out) -->
  <a
    href={twitterUrl}
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Follow on Twitter/X (deprecated)"
    class="twitter-layer"
  >
    <div class="twitter-stamp">
      <!-- Stamp border -->
      <svg class="stamp-border" viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true">
        <rect x="2" y="2" width="96" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="6 3" />
      </svg>
      
      <!-- Stamp content -->
      <div class="stamp-inner">
        <svg class="twitter-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
        <span class="stamp-text">TWITTER</span>
      </div>
      
      <!-- Red cross-out / REJECTED effect -->
      <svg class="crossout" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
        <line x1="8" y1="35" x2="92" y2="8" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
        <line x1="10" y1="10" x2="88" y2="32" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.7" />
      </svg>
    </div>
    
    <!-- Handwritten annotation -->
    <span class="pencil-note twitter-note">deprecated :(</span>
  </a>
  
  <!-- Bluesky layer (on top, the replacement) -->
  <a
    href={blueskyUrl}
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Follow on Bluesky"
    class="bluesky-layer"
  >
    <div class="bsky-tape">
      <div class="tape-pattern" aria-hidden="true"></div>
      <div class="tape-content">
        <svg class="bsky-icon" viewBox="0 0 360 320" aria-hidden="true">
          <path fill="currentColor" d="M180 141.964C163.699 110.262 119.308 51.1817 78.0347 22.044C38.4971 -5.86834 23.414 -1.03207 13.526 3.43594C2.08093 8.60755 0 26.1785 0 36.5164C0 46.8542 5.66748 121.272 9.36416 133.694C21.5786 174.738 65.0603 188.607 105.104 184.156C60.6155 190.86 -2.53906 211.1 39.7611 277.467C83.92 346.368 112.722 273.402 180 141.964C247.278 273.402 276.08 346.368 320.239 277.467C362.539 211.1 299.385 190.86 254.896 184.156C294.94 188.607 338.421 174.738 350.636 133.694C354.333 121.272 360 46.8542 360 36.5164C360 26.1785 357.919 8.60755 346.474 3.43594C336.586 -1.03207 321.503 -5.86834 281.965 22.044C240.692 51.1817 196.301 110.262 180 141.964Z"/>
        </svg>
        <span class="tape-text">BLUESKY</span>
      </div>
    </div>
    
    <!-- Handwritten annotation -->
    <span class="pencil-note bsky-note">use this one!</span>
  </a>
  
  <!-- Decorative pin holding both -->
  <div class="pin-overlay" aria-hidden="true"></div>
</div>

<style>
  /* ========== RIVALRY ARTIFACT CONTAINER ========== */
  .rivalry-artifact {
    position: relative;
    display: inline-block;
    width: 140px;
    height: 100px;
    margin: 12px;
    /* Slight tilt for organic feel */
    transform: rotate(-1.5deg);
  }

  /* Paper/cork backing */
  .rivalry-backing {
    position: absolute;
    inset: -8px;
    background: linear-gradient(
      145deg,
      hsl(35, 25%, 88%) 0%,
      hsl(38, 20%, 85%) 100%
    );
    border-radius: 4px;
    box-shadow: 
      0 2px 8px rgba(0, 0, 0, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.4);
    opacity: 0.6;
  }

  /* ========== TWITTER LAYER (underneath) ========== */
  .twitter-layer {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    text-decoration: none;
    z-index: 1;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .twitter-stamp {
    position: relative;
    padding: 8px 14px;
    color: hsl(0, 45%, 42%); /* Rust red / stamped ink */
    mix-blend-mode: multiply;
    transform: rotate(-3deg);
    opacity: 0.85;
    transition: transform 0.15s ease;
  }

  .twitter-layer:hover .twitter-stamp,
  .twitter-layer:focus-visible .twitter-stamp {
    transform: rotate(-3deg) translateX(-1px) translateY(1px);
  }

  /* Jitter on hover (subtle) */
  .rivalry-artifact:not(.no-motion) .twitter-layer:hover .twitter-stamp {
    animation: stamp-jitter 0.15s ease-in-out;
  }

  @keyframes stamp-jitter {
    0%, 100% { transform: rotate(-3deg); }
    25% { transform: rotate(-4deg) translateX(-1px); }
    50% { transform: rotate(-2.5deg) translateY(1px); }
    75% { transform: rotate(-3.5deg) translateX(1px); }
  }

  .twitter-layer:focus-visible {
    outline: 2px solid hsl(0, 45%, 50%);
    outline-offset: 4px;
    border-radius: 2px;
  }

  .stamp-border {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    opacity: 0.7;
  }

  .stamp-inner {
    display: flex;
    align-items: center;
    gap: 6px;
    position: relative;
    z-index: 2;
  }

  .twitter-icon {
    width: 13px;
    height: 13px;
    opacity: 0.8;
  }

  .stamp-text {
    font-family: var(--font-family-sans);
    text-transform: uppercase;
    font-weight: 800;
    letter-spacing: 1px;
    font-size: 0.72rem;
  }

  /* Cross-out effect */
  .crossout {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    color: hsl(0, 55%, 45%);
    pointer-events: none;
    opacity: 0.6;
    z-index: 3;
  }

  /* ========== BLUESKY LAYER (on top, replacement) ========== */
  .bluesky-layer {
    position: absolute;
    bottom: 4px;
    left: 10px;
    right: -8px;
    text-decoration: none;
    z-index: 5;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .bsky-tape {
    position: relative;
    padding: 7px 14px;
    /* Soft sky blue tape */
    background: linear-gradient(135deg, 
      hsla(200, 65%, 68%, 0.88) 0%, 
      hsla(205, 60%, 62%, 0.92) 100%
    );
    transform: rotate(2deg);
    box-shadow: 
      0 2px 6px rgba(0, 0, 0, 0.1),
      0 3px 10px rgba(100, 160, 200, 0.12),
      inset 0 1px 0 rgba(255, 255, 255, 0.35);
    transition: 
      transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1),
      box-shadow 0.2s ease;
    /* Washi tape torn edges */
    clip-path: polygon(
      0% 15%, 5% 0%, 12% 12%, 19% 0%, 26% 10%, 33% 0%, 40% 12%, 47% 0%, 54% 10%, 61% 0%, 68% 12%, 75% 0%, 82% 10%, 89% 0%, 96% 12%, 100% 0%,
      100% 85%, 95% 100%, 88% 88%, 81% 100%, 74% 90%, 67% 100%, 60% 88%, 53% 100%, 46% 90%, 39% 100%, 32% 88%, 25% 100%, 18% 90%, 11% 100%, 4% 88%, 0% 100%
    );
  }

  .bluesky-layer:hover .bsky-tape,
  .bluesky-layer:focus-visible .bsky-tape {
    transform: rotate(0deg) scale(1.04) translateY(-2px);
    box-shadow: 
      0 4px 12px rgba(0, 0, 0, 0.14),
      0 6px 16px rgba(100, 160, 200, 0.18),
      inset 0 1px 0 rgba(255, 255, 255, 0.4);
  }

  .bluesky-layer:focus-visible {
    outline: 2px solid hsl(200, 60%, 55%);
    outline-offset: 4px;
    border-radius: 2px;
  }

  /* Tape pattern overlay */
  .tape-pattern {
    position: absolute;
    inset: 0;
    background-image: 
      radial-gradient(circle, rgba(255,255,255,0.2) 1px, transparent 1px);
    background-size: 6px 6px;
    pointer-events: none;
    opacity: 0.5;
  }

  .tape-content {
    display: flex;
    align-items: center;
    gap: 6px;
    position: relative;
    z-index: 2;
  }

  .bsky-icon {
    width: 14px;
    height: 14px;
    color: rgba(255, 255, 255, 0.95);
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.15));
  }

  .tape-text {
    font-family: var(--font-family-sans);
    text-transform: uppercase;
    font-weight: 700;
    letter-spacing: 0.5px;
    font-size: 0.75rem;
    color: #fff;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.15);
  }

  /* ========== PENCIL ANNOTATIONS ========== */
  .pencil-note {
    position: absolute;
    font-family: var(--font-family-serif);
    font-style: italic;
    font-size: 0.5rem;
    color: #888;
    opacity: 0.55;
    pointer-events: none;
    white-space: nowrap;
  }

  .twitter-note {
    bottom: -2px;
    left: 50%;
    transform: translateX(-50%) rotate(-2deg);
  }

  .bsky-note {
    top: -8px;
    right: 0;
    transform: rotate(3deg);
    color: hsl(200, 40%, 50%);
    opacity: 0.7;
  }

  /* ========== DECORATIVE PIN ========== */
  .pin-overlay {
    position: absolute;
    top: -4px;
    left: 50%;
    transform: translateX(-50%);
    width: 10px;
    height: 10px;
    background: radial-gradient(circle at 30% 30%, 
      hsl(45, 30%, 75%) 0%,
      hsl(45, 25%, 60%) 50%,
      hsl(45, 20%, 50%) 100%
    );
    border-radius: 50%;
    box-shadow: 
      0 2px 4px rgba(0, 0, 0, 0.2),
      inset 0 1px 1px rgba(255, 255, 255, 0.4);
    z-index: 10;
  }

  /* ========== RESPONSIVE ========== */
  @media (max-width: 480px) {
    .rivalry-artifact {
      width: 130px;
      height: 90px;
      transform: rotate(-0.5deg);
    }

    .stamp-text,
    .tape-text {
      font-size: 0.68rem;
    }

    .pencil-note {
      font-size: 0.45rem;
    }
  }

  /* ========== REDUCED MOTION ========== */
  .no-motion .twitter-stamp,
  .no-motion .bsky-tape {
    transition: none !important;
  }

  .no-motion .twitter-layer:hover .twitter-stamp {
    animation: none !important;
    transform: rotate(-3deg) !important;
  }

  .no-motion .bluesky-layer:hover .bsky-tape {
    transform: rotate(2deg) !important;
  }
</style>
