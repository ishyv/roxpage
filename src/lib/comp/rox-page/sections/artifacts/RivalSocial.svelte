<script lang="ts">
  import { reveal } from "$lib/motion/reveal";

  interface Props {
    twitterUrl?: string;
    blueskyUrl?: string;
    class?: string;
  }

  let {
    twitterUrl = "https://twitter.com/roxxannexp",
    blueskyUrl = "https://bsky.app/profile/roxxannexp.bsky.social",
    class: className = ""
  }: Props = $props();

  // Check for reduced motion preference
  let prefersReducedMotion = $state(false);
  
  $effect(() => {
    if (typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      prefersReducedMotion = mediaQuery.matches;
      
      const handleChange = (e: MediaQueryListEvent) => {
        prefersReducedMotion = e.matches;
      };
      
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  });
</script>

<div class="rival-cluster {className}" use:reveal={{ delay: 250, scale: 0.95, duration: 400 }}>
  <!-- Twitter Piece (evil-ish stamp) -->
  <a 
    href={twitterUrl}
    target="_blank"
    rel="noopener noreferrer"
    class="twitter-stamp"
    class:reduced-motion={prefersReducedMotion}
    aria-label="Twitter link"
  >
    <div class="stamp-body">
      <!-- Cross-out line behind (subtle) -->
      <svg class="crossout-line" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M5,35 L95,5" stroke="currentColor" stroke-width="1.5" opacity="0.15" />
      </svg>
      
      <!-- Dashed border -->
      <svg class="stamp-border" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
        <rect x="2" y="2" width="96" height="36" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 2" />
      </svg>
      
      <div class="stamp-content">
        <!-- Twitter X icon (simple inline SVG) -->
        <svg class="twitter-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
        
        <span class="stamp-label">TWITTER</span>
      </div>
      
      <!-- Pencil annotation -->
      <span class="pencil-note">bad twitter</span>
    </div>
  </a>

  <!-- Bluesky Piece (good-ish washi tape) -->
  <a 
    href={blueskyUrl}
    target="_blank"
    rel="noopener noreferrer"
    class="bsky-tape"
    class:reduced-motion={prefersReducedMotion}
    aria-label="Bluesky link"
  >
    <div class="tape-body">
      <!-- Bluesky butterfly icon (simplified custom icon inspired by Bluesky's design) -->
      <svg class="bsky-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <!-- Simplified butterfly shape: left wing, right wing, body -->
        <path d="M8 6c-2 2-3 4-3 6 0 1 .5 2 1 2.5-.5 0-1-.2-1.5-.5C3 13 2 11 2 9c0-1 .5-2 1.5-2s2 .5 2.5 1c.5-1 1.5-2 2-2zm8 0c2 2 3 4 3 6 0 1-.5 2-1 2.5.5 0 1-.2 1.5-.5 1.5-1 2.5-3 2.5-5 0-1-.5-2-1.5-2s-2 .5-2.5 1c-.5-1-1.5-2-2-2zm-4 11c1 0 2 .5 3 1-1 1-2 1.5-3 1.5s-2-.5-3-1.5c1-.5 2-1 3-1z"/>
      </svg>
      
      <span class="tape-label">BLUESKY</span>
      
      <!-- Pencil annotation -->
      <span class="pencil-note-bsky">less bad twitter</span>
    </div>
  </a>
</div>

<style>
  /* === WRAPPER === */
  .rival-cluster {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 1rem;
    min-height: 100px;
  }

  /* === TWITTER STAMP (evil-ish) === */
  .twitter-stamp {
    position: relative;
    display: inline-block;
    text-decoration: none;
    transform: rotate(-3deg);
    transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), 
                filter 0.2s ease;
    cursor: pointer;
    z-index: 1;
    -webkit-tap-highlight-color: transparent;
  }

  .twitter-stamp:hover {
    transform: rotate(0deg) scale(1.05) translateY(-2px);
    filter: brightness(1.05);
    z-index: 10;
  }

  .twitter-stamp:focus-visible {
    outline: 2px solid var(--color-ink-muted);
    outline-offset: 4px;
    border-radius: 4px;
  }

  .stamp-body {
    position: relative;
    padding: 0.75rem 1.25rem;
    min-width: 140px;
    background: var(--color-paper-warm);
    box-shadow: var(--shadow-sticky);
  }

  .crossout-line {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    color: #c45c4d; /* Dusty red */
  }

  .stamp-border {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    color: #c45c4d; /* Dusty red */
  }

  .stamp-content {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    color: #c45c4d;
    mix-blend-mode: multiply;
  }

  .twitter-icon {
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
  }

  .stamp-label {
    font-family: var(--font-family-sans);
    text-transform: uppercase;
    font-weight: 800;
    letter-spacing: 1px;
    font-size: 0.85rem;
    opacity: 0.9;
  }

  .pencil-note {
    position: absolute;
    bottom: -1.2rem;
    right: 0.5rem;
    font-family: var(--font-family-serif);
    font-size: 0.6rem;
    font-style: italic;
    color: var(--color-ink-muted);
    opacity: 0.7;
    pointer-events: none;
  }

  /* === BLUESKY TAPE (good-ish) === */
  .bsky-tape {
    position: relative;
    display: inline-block;
    text-decoration: none;
    transform: rotate(2deg) translateY(4px);
    transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), 
                filter 0.2s ease;
    cursor: pointer;
    z-index: 2;
    -webkit-tap-highlight-color: transparent;
  }

  .bsky-tape:hover {
    transform: rotate(0deg) scale(1.05) translateY(-2px);
    filter: brightness(1.05);
    z-index: 10;
  }

  .bsky-tape:focus-visible {
    outline: 2px solid var(--color-ink-muted);
    outline-offset: 4px;
    border-radius: 4px;
  }

  .tape-body {
    position: relative;
    padding: 0.5rem 1rem;
    min-width: 140px;
    background: #5b8fb9; /* Muted sky-blue */
    color: #fff;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    box-shadow: var(--shadow-sticky);
    
    /* Washi tape torn edges via clip-path for visual effect (consistent with existing codebase style) */
    clip-path: polygon(
      0% 5%, 5% 0%, 15% 5%, 25% 0%, 35% 4%, 45% 0%, 55% 5%, 65% 0%, 75% 4%, 85% 0%, 95% 5%, 100% 0%,
      100% 95%, 95% 100%, 85% 95%, 75% 100%, 65% 96%, 55% 100%, 45% 96%, 35% 100%, 25% 95%, 15% 100%, 5% 95%, 0% 100%
    );
  }

  /* Pattern overlay for texture */
  .tape-body::after {
    content: "";
    position: absolute;
    inset: 0;
    background-image: linear-gradient(
      45deg,
      rgba(255, 255, 255, 0.1) 25%,
      transparent 25%,
      transparent 50%,
      rgba(255, 255, 255, 0.1) 50%,
      rgba(255, 255, 255, 0.1) 75%,
      transparent 75%,
      transparent
    );
    background-size: 8px 8px;
    pointer-events: none;
  }

  .bsky-icon {
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
    position: relative;
    z-index: 1;
  }

  .tape-label {
    font-family: var(--font-family-sans);
    text-transform: uppercase;
    font-weight: 700;
    letter-spacing: 0.5px;
    font-size: 0.85rem;
    position: relative;
    z-index: 1;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  }

  .pencil-note-bsky {
    position: absolute;
    bottom: -1.2rem;
    left: 0.5rem;
    font-family: var(--font-family-serif);
    font-size: 0.6rem;
    font-style: italic;
    color: var(--color-ink-muted);
    opacity: 0.7;
    pointer-events: none;
  }

  /* === RESPONSIVE === */
  @media (max-width: 768px) {
    .rival-cluster {
      flex-direction: column;
      gap: 1.5rem;
      padding: 0.5rem;
    }

    .twitter-stamp {
      transform: rotate(-2deg);
    }

    .bsky-tape {
      transform: rotate(3deg) translateY(0);
    }

    .stamp-body,
    .tape-body {
      min-width: 160px;
      padding: 0.75rem 1.5rem;
    }

    /* Ensure minimum tap target size */
    .twitter-stamp,
    .bsky-tape {
      min-height: 44px;
      min-width: 44px;
    }

    .pencil-note,
    .pencil-note-bsky {
      bottom: -1.5rem;
      font-size: 0.65rem;
    }
  }

  /* === REDUCED MOTION === */
  @media (prefers-reduced-motion: reduce) {
    .twitter-stamp,
    .bsky-tape {
      transition: none;
    }

    .twitter-stamp:hover,
    .bsky-tape:hover {
      transform: none;
      filter: none;
    }

    .twitter-stamp.reduced-motion:hover,
    .bsky-tape.reduced-motion:hover {
      opacity: 0.9;
    }
  }
</style>
