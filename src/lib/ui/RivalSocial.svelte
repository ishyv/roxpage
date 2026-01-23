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
  Rivalry artifact: Twitter (evil-ish stamp) + Bluesky (good-ish washi tape)
  Two separate clickable links, visually paired on a desk/collage.
-->
<div class="rival-cluster {className}">
  <!-- Twitter: stamp / warning-ish -->
  <a
    href={twitterUrl}
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Follow on Twitter"
    class="twitter-stamp"
    class:no-motion={reducedMotion}
  >
    <div class="stamp-border-box">
      <svg class="stamp-svg-border" viewBox="0 0 100 40" preserveAspectRatio="none">
        <path d="M2,2 L98,2 L98,38 L2,38 Z" fill="none" class="stamp-path" />
      </svg>
      <div class="stamp-content">
        <!-- Twitter/X SVG icon (simple monochrome) -->
        <svg class="twitter-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
        <span class="stamp-label">TWITTER</span>
      </div>
    </div>
    <!-- Subtle cross-out scribble behind (very light) -->
    <svg class="crossout-scribble" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
      <path d="M5,15 Q25,5 50,12 T95,8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    </svg>
    <!-- Pencil annotation -->
    <span class="pencil-note twitter-note">bad twitter</span>
  </a>

  <!-- Bluesky: washi tape / clean label -->
  <a
    href={blueskyUrl}
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Follow on Bluesky"
    class="bsky-tape"
    class:no-motion={reducedMotion}
  >
    <div class="tape-content">
      <!-- Bluesky butterfly SVG icon (simple monochrome) -->
      <svg class="bsky-icon" viewBox="0 0 360 320" aria-hidden="true">
        <path fill="currentColor" d="M180 141.964C163.699 110.262 119.308 51.1817 78.0347 22.044C38.4971 -5.86834 23.414 -1.03207 13.526 3.43594C2.08093 8.60755 0 26.1785 0 36.5164C0 46.8542 5.66748 121.272 9.36416 133.694C21.5786 174.738 65.0603 188.607 105.104 184.156C60.6155 190.86 -2.53906 211.1 39.7611 277.467C83.92 346.368 112.722 273.402 180 141.964C247.278 273.402 276.08 346.368 320.239 277.467C362.539 211.1 299.385 190.86 254.896 184.156C294.94 188.607 338.421 174.738 350.636 133.694C354.333 121.272 360 46.8542 360 36.5164C360 26.1785 357.919 8.60755 346.474 3.43594C336.586 -1.03207 321.503 -5.86834 281.965 22.044C240.692 51.1817 196.301 110.262 180 141.964Z"/>
      </svg>
      <span class="tape-label">BLUESKY</span>
    </div>
    <!-- Pencil annotation -->
    <span class="pencil-note bsky-note">less bad twitter</span>
  </a>
</div>

<style>
  /* ========== CLUSTER WRAPPER ========== */
  .rival-cluster {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    gap: 0.25rem;
    margin: 8px;
    /* Slight tilt for the whole cluster */
    transform: rotate(-1deg);
  }

  /* ========== TWITTER STAMP ========== */
  .twitter-stamp {
    position: relative;
    display: inline-block;
    text-decoration: none;
    color: #a04030; /* Dusty red */
    padding: 8px 16px;
    transform: rotate(-2deg);
    mix-blend-mode: multiply;
    transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.2s ease;
    cursor: pointer;
    z-index: 1;
    -webkit-tap-highlight-color: transparent;
  }

  .twitter-stamp:hover,
  .twitter-stamp:focus-visible {
    z-index: 10;
    transform: rotate(0deg) scale(1.05) translateY(-2px);
    filter: brightness(1.05);
  }

  .twitter-stamp:focus-visible {
    outline: 2px solid #a04030;
    outline-offset: 3px;
    border-radius: 2px;
  }

  .twitter-stamp.no-motion,
  .twitter-stamp.no-motion:hover,
  .twitter-stamp.no-motion:focus-visible {
    transform: rotate(-2deg);
    transition: none;
  }

  .stamp-border-box {
    position: relative;
    display: flex;
    align-items: center;
  }

  .stamp-svg-border {
    position: absolute;
    inset: -4px;
    width: calc(100% + 8px);
    height: calc(100% + 8px);
    pointer-events: none;
  }

  .stamp-path {
    stroke: currentColor;
    stroke-width: 2;
    stroke-dasharray: 5 3;
    fill: none;
  }

  .stamp-content {
    display: flex;
    align-items: center;
    gap: 6px;
    position: relative;
    z-index: 2;
  }

  .twitter-icon {
    width: 14px;
    height: 14px;
    opacity: 0.85;
  }

  .stamp-label {
    font-family: var(--font-family-sans);
    text-transform: uppercase;
    font-weight: 800;
    letter-spacing: 1px;
    font-size: 0.8rem;
    opacity: 0.9;
  }

  /* Cross-out scribble behind the stamp */
  .crossout-scribble {
    position: absolute;
    top: 50%;
    left: 0;
    width: 100%;
    height: 20px;
    pointer-events: none;
    opacity: 0.15;
    color: #a04030;
    transform: translateY(-50%);
    z-index: 0;
  }

  /* ========== BLUESKY WASHI TAPE ========== */
  .bsky-tape {
    position: relative;
    display: inline-block;
    text-decoration: none;
    color: #4a7c9b; /* Muted sky-blue */
    background: linear-gradient(135deg, rgba(180, 210, 235, 0.85) 0%, rgba(150, 195, 225, 0.9) 100%);
    padding: 6px 14px;
    transform: rotate(1.5deg) translateY(-4px);
    transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.2s ease;
    cursor: pointer;
    z-index: 2;
    box-shadow: 
      0 1px 2px rgba(0, 0, 0, 0.06),
      0 2px 4px rgba(74, 124, 155, 0.08);
    -webkit-tap-highlight-color: transparent;
    /* Irregular torn edges like washi tape */
    clip-path: polygon(
      0% 8%, 4% 0%, 12% 6%, 20% 0%, 28% 5%, 36% 0%, 44% 6%, 52% 0%, 60% 5%, 68% 0%, 76% 6%, 84% 0%, 92% 5%, 100% 0%,
      100% 92%, 96% 100%, 88% 94%, 80% 100%, 72% 95%, 64% 100%, 56% 94%, 48% 100%, 40% 95%, 32% 100%, 24% 94%, 16% 100%, 8% 95%, 0% 100%
    );
  }

  /* Subtle pattern overlay */
  .bsky-tape::after {
    content: "";
    position: absolute;
    inset: 0;
    background-image: linear-gradient(45deg, rgba(255,255,255,0.15) 25%, transparent 25%, transparent 50%, rgba(255,255,255,0.15) 50%, rgba(255,255,255,0.15) 75%, transparent 75%, transparent);
    background-size: 8px 8px;
    pointer-events: none;
    opacity: 0.5;
  }

  .bsky-tape:hover,
  .bsky-tape:focus-visible {
    z-index: 10;
    transform: rotate(0deg) scale(1.05) translateY(-6px);
    filter: brightness(1.05);
  }

  .bsky-tape:focus-visible {
    outline: 2px solid #4a7c9b;
    outline-offset: 3px;
    border-radius: 2px;
  }

  .bsky-tape.no-motion,
  .bsky-tape.no-motion:hover,
  .bsky-tape.no-motion:focus-visible {
    transform: rotate(1.5deg) translateY(-4px);
    transition: none;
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
    opacity: 0.9;
  }

  .tape-label {
    font-family: var(--font-family-sans);
    text-transform: uppercase;
    font-weight: 700;
    letter-spacing: 0.5px;
    font-size: 0.8rem;
    text-shadow: 0 1px 0 rgba(255, 255, 255, 0.3);
  }

  /* ========== PENCIL ANNOTATIONS ========== */
  .pencil-note {
    position: absolute;
    font-family: var(--font-family-serif);
    font-style: italic;
    font-size: 0.55rem;
    color: #999;
    opacity: 0.5;
    pointer-events: none;
    white-space: nowrap;
  }

  .twitter-note {
    bottom: -10px;
    right: 4px;
    transform: rotate(-3deg);
  }

  .bsky-note {
    bottom: -10px;
    left: 4px;
    transform: rotate(2deg);
  }

  /* ========== MOBILE RESPONSIVE ========== */
  @media (max-width: 480px) {
    .rival-cluster {
      transform: rotate(0deg);
    }
    
    .twitter-stamp {
      transform: rotate(-1deg);
    }
    
    .bsky-tape {
      transform: rotate(0.5deg) translateY(-2px);
    }
    
    .pencil-note {
      font-size: 0.5rem;
    }
  }

  /* ========== REDUCED MOTION ========== */
  @media (prefers-reduced-motion: reduce) {
    .twitter-stamp,
    .bsky-tape {
      transition: none !important;
    }
    
    .twitter-stamp:hover,
    .twitter-stamp:focus-visible {
      transform: rotate(-2deg) !important;
    }
    
    .bsky-tape:hover,
    .bsky-tape:focus-visible {
      transform: rotate(1.5deg) translateY(-4px) !important;
    }
  }
</style>
