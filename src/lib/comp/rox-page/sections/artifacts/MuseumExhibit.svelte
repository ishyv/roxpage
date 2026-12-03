<!--
  MuseumExhibit.svelte
  
  Museum-inspired "display case" presentation for the About section.
  Features a gilded metal frame around a clean paper plaque, with
  velvet/drape backdrop and subtle gallery lighting effects.
  
  Design Philosophy:
  - Feels like an expensive museum artifact while maintaining paper theme
  - No overlays behind text content (readability first)
  - Roman-inspired touches: laurel corners, catalog numbers, gallery labels
  - Respects prefers-reduced-motion for all animations
  
  Tunable knobs:
  - --exhibit-frame-width: Metal frame thickness (default: 14px)
  - --exhibit-velvet-intensity: Backdrop darkness (0-1, default: 0.85)
  - --exhibit-spotlight-intensity: Vignette brightness (0-1, default: 0.4)
  - --exhibit-glint-speed: Hover animation duration (default: 0.6s)
-->
<script lang="ts">
  import { reveal } from "$lib/motion/reveal";

  interface Props {
    delay?: number;
    class?: string;
  }

  let { 
    delay = 0,
    class: className = "" 
  }: Props = $props();

  let isHovered = $state(false);

  // Content data - curator-style presentation
  const exhibitTitle = "ROXXANNE";
  const catalogNumber = "COSMIC PAPER. ORIGIN: ???";
  
  const curatorSummary = `A 'paper' turned into a VTuber who fills her days with severe procrastination and mayhaps some streams, L gamer. W  yapper.`;
  
  const espressoQuote = `"On my 4th espresso shot… I need more."`;
  
  const knownFor = [
    "Art streams & Life-ending Advice",
    "Chronic Skill Issues",
    "200+ hour tangent masterclasses",
    "BL enthusiasm (whatever that means)"
  ];
  
  const visitorAdvisory = `To any viewers who may be considering consumig this info-hazard level content, please reconsider.`;
</script>

<div 
  class="museum-exhibit {className}"
  class:is-hovered={isHovered}
  use:reveal={{ delay, y: 20, scale: 0.98 }}
  role="article"
  aria-label="Exhibit: Roxxanne - Character information display"
  onmouseenter={() => isHovered = true}
  onmouseleave={() => isHovered = false}
>
  <!-- LAYER 1: Velvet backdrop with gallery lighting -->
  <div class="velvet-backdrop" aria-hidden="true">
    <div class="velvet-folds"></div>
    <div class="gallery-spotlight"></div>
  </div>
  
  <!-- LAYER 2: The gilded metal frame -->
  <div class="gilded-frame">
    <!-- Frame bevels for 3D depth -->
    <div class="frame-bevel frame-bevel-outer" aria-hidden="true"></div>
    <div class="frame-bevel frame-bevel-inner" aria-hidden="true"></div>
    
    <!-- Subtle metal scratches/noise texture -->
    <div class="frame-texture" aria-hidden="true"></div>
    
    <!-- Hover glint animation layer -->
    <div class="frame-glint" aria-hidden="true"></div>
    
    <!-- Laurel corner motifs -->
    <svg class="laurel laurel-tl" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M8 32 Q12 24 8 16 M12 30 Q14 24 12 18 M6 28 Q10 22 6 14" 
            fill="none" 
            stroke="currentColor" 
            stroke-width="1.5" 
            stroke-linecap="round"/>
    </svg>
    <svg class="laurel laurel-tr" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M32 32 Q28 24 32 16 M28 30 Q26 24 28 18 M34 28 Q30 22 34 14" 
            fill="none" 
            stroke="currentColor" 
            stroke-width="1.5" 
            stroke-linecap="round"/>
    </svg>
    <svg class="laurel laurel-bl" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M8 8 Q12 16 8 24 M12 10 Q14 16 12 22 M6 12 Q10 18 6 26" 
            fill="none" 
            stroke="currentColor" 
            stroke-width="1.5" 
            stroke-linecap="round"/>
    </svg>
    <svg class="laurel laurel-br" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M32 8 Q28 16 32 24 M28 10 Q26 16 28 22 M34 12 Q30 18 34 26" 
            fill="none" 
            stroke="currentColor" 
            stroke-width="1.5" 
            stroke-linecap="round"/>
    </svg>
    
    <!-- LAYER 3: The paper plaque (readable content area) -->
    <div class="paper-plaque">
      <!-- Background Bouncer Layer -->
      <div class="bouncer-layer" aria-hidden="true">
        <div class="x-axis-anim">
          <div class="y-axis-anim">
            <img 
              src="/rox_page_assets/rox_char.webp" 
              class="bouncer-img" width="469" height="532" loading="lazy" decoding="async"
              alt="" 
            />
          </div>
        </div>
      </div>

      <!-- Content text layer (above bouncer) -->
      <div class="plaque-content-layer">
        <!-- Exhibit header -->
        <header class="exhibit-header">
        <span class="exhibit-label">EXHIBIT</span>
        <h2 class="exhibit-title">{exhibitTitle}</h2>
        <span class="catalog-number">{catalogNumber}</span>
      </header>
      
      <!-- Curator summary -->
      <div class="curator-block">
        <span class="block-label">Curator's Notes</span>
        <p class="curator-summary">{curatorSummary}</p>
      </div>
      
      <!-- Espresso quote as catalog annotation -->
      <blockquote class="catalog-quote">
        <span class="quote-mark">"</span>
        {espressoQuote.slice(1, -1)}
        <span class="quote-mark">"</span>
        <cite class="quote-cite">— Field observation, circa 2024</cite>
      </blockquote>
      
      <!-- Known For list -->
      <div class="known-for-block">
        <span class="block-label">Known For</span>
        <ul class="known-for-list">
          {#each knownFor as item}
            <li class="known-for-item">{item}</li>
          {/each}
        </ul>
      </div>
      
      <!-- Visitor Advisory -->
      <div class="advisory-block">
        <span class="block-label">Visitor Advisory</span>
        <p class="advisory-text">{visitorAdvisory}</p>
      </div>
      
      <!-- CTA Row -->
      <div class="cta-row">
        <a href="https://twitch.tv/roxxanne" 
           target="_blank" 
           rel="noopener noreferrer" 
           class="cta-button cta-primary">
          <span class="cta-icon">▶</span>
          Watch Live
        </a>
        <!-- <a href="#lore" class="cta-button cta-secondary">
          <span class="cta-icon">📜</span>
          Full Lore
        </a>
        <a href="#schedule" class="cta-link">
          See visiting hours →
        </a> -->
      </div>
      </div> <!-- End plaque-content-layer -->
    </div>
    
    <!-- Gallery label at bottom -->
    <div class="gallery-label">
      <span class="label-text">On permanent display</span>
    </div>
  </div>
</div>

<style>
  /* ========== LOCAL MUSEUM TOKENS ========== */
  /* These extend the site's design system for this component */
  .museum-exhibit {
    /* Frame dimensions */
    --exhibit-frame-width: 14px;
    --exhibit-velvet-intensity: 0.85;
    --exhibit-spotlight-intensity: 0.4;
    --exhibit-glint-speed: 0.6s;
    
    /* Metal colors (bronze/gold) */
    --metal-gold: #c9a227;
    --metal-gold-light: #e6c84a;
    --metal-gold-dark: #8b6914;
    --metal-bronze: #8b6914;
    --metal-bronze-light: #a67c00;
    --metal-bronze-dark: #5d4a1f;
    
    /* Velvet colors */
    --velvet-deep: #1e1823;
    --velvet-mid: #2d2533;
    --velvet-highlight: #3d3344;
    
    position: relative;
    max-width: 680px;
    margin: 0 auto;
    padding: 2rem;
  }

  /* ========== LAYER 1: VELVET BACKDROP ========== */
  .velvet-backdrop {
    position: absolute;
    inset: 0;
    border-radius: 8px;
    overflow: hidden;
    z-index: 0;
  }

  .velvet-folds {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      135deg,
      var(--velvet-deep) 0%,
      var(--velvet-mid) 30%,
      var(--velvet-highlight) 50%,
      var(--velvet-mid) 70%,
      var(--velvet-deep) 100%
    );
    opacity: var(--exhibit-velvet-intensity);
    
    /* Subtle fold texture via layered gradients */
    background-image:
      linear-gradient(
        135deg,
        var(--velvet-deep) 0%,
        var(--velvet-mid) 30%,
        var(--velvet-highlight) 50%,
        var(--velvet-mid) 70%,
        var(--velvet-deep) 100%
      ),
      repeating-linear-gradient(
        90deg,
        transparent 0px,
        transparent 40px,
        rgba(0, 0, 0, 0.03) 40px,
        rgba(0, 0, 0, 0.03) 80px
      );
  }

  /* Gallery spotlight / vignette effect */
  .gallery-spotlight {
    position: absolute;
    inset: 0;
    background: radial-gradient(
      ellipse 80% 70% at 50% 30%,
      rgba(255, 250, 240, var(--exhibit-spotlight-intensity)) 0%,
      rgba(255, 250, 240, 0.1) 40%,
      transparent 70%
    );
    pointer-events: none;
  }

  /* ========== LAYER 2: GILDED METAL FRAME ========== */
  .gilded-frame {
    position: relative;
    padding: var(--exhibit-frame-width);
    z-index: 1;
    
    /* Multi-layer metal gradient for realistic sheen */
    background: 
      linear-gradient(
        145deg,
        var(--metal-gold-light) 0%,
        var(--metal-gold) 15%,
        var(--metal-bronze-light) 40%,
        var(--metal-gold-dark) 60%,
        var(--metal-bronze) 80%,
        var(--metal-bronze-dark) 100%
      );
    
    border-radius: 6px;
    
    /* Cast shadow for depth */
    box-shadow:
      0 12px 48px rgba(0, 0, 0, 0.35),
      0 4px 16px rgba(0, 0, 0, 0.2),
      inset 0 1px 0 rgba(255, 255, 255, 0.25),
      inset 0 -1px 0 rgba(0, 0, 0, 0.2);
    
    transition: box-shadow var(--transition-smooth, 0.3s ease);
  }

  .museum-exhibit.is-hovered .gilded-frame {
    box-shadow:
      0 16px 64px rgba(0, 0, 0, 0.4),
      0 6px 24px rgba(0, 0, 0, 0.25),
      inset 0 1px 0 rgba(255, 255, 255, 0.3),
      inset 0 -1px 0 rgba(0, 0, 0, 0.2);
  }

  /* Frame bevels for 3D effect */
  .frame-bevel {
    position: absolute;
    pointer-events: none;
    border-radius: 6px;
  }

  .frame-bevel-outer {
    inset: 0;
    border: 2px solid transparent;
    border-top-color: rgba(255, 255, 255, 0.35);
    border-left-color: rgba(255, 255, 255, 0.25);
    border-bottom-color: rgba(0, 0, 0, 0.3);
    border-right-color: rgba(0, 0, 0, 0.25);
  }

  .frame-bevel-inner {
    inset: calc(var(--exhibit-frame-width) - 2px);
    border: 1px solid transparent;
    border-top-color: rgba(0, 0, 0, 0.2);
    border-left-color: rgba(0, 0, 0, 0.15);
    border-bottom-color: rgba(255, 255, 255, 0.15);
    border-right-color: rgba(255, 255, 255, 0.1);
    border-radius: 2px;
  }

  /* Subtle texture overlay for scratches/noise */
  .frame-texture {
    position: absolute;
    inset: 0;
    border-radius: 6px;
    opacity: 0.08;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
    pointer-events: none;
    mix-blend-mode: overlay;
  }

  /* Hover glint animation */
  .frame-glint {
    position: absolute;
    inset: 0;
    border-radius: 6px;
    background: linear-gradient(
      105deg,
      transparent 0%,
      transparent 40%,
      rgba(255, 255, 255, 0.15) 45%,
      rgba(255, 255, 255, 0.25) 50%,
      rgba(255, 255, 255, 0.15) 55%,
      transparent 60%,
      transparent 100%
    );
    opacity: 0;
    transform: translateX(-100%);
    pointer-events: none;
    transition: opacity 0.2s ease;
  }

  .museum-exhibit.is-hovered .frame-glint {
    opacity: 1;
    animation: glint-sweep var(--exhibit-glint-speed) ease forwards;
  }

  @keyframes glint-sweep {
    from { transform: translateX(-100%); }
    to { transform: translateX(100%); }
  }

  @media (prefers-reduced-motion: reduce) {
    .frame-glint {
      display: none;
    }
  }

  /* Laurel corner motifs */
  .laurel {
    position: absolute;
    width: 28px;
    height: 28px;
    color: var(--metal-gold-light);
    opacity: 0.7;
    z-index: 2;
  }

  .laurel-tl { top: 3px; left: 3px; }
  .laurel-tr { top: 3px; right: 3px; }
  .laurel-bl { bottom: 3px; left: 3px; }
  .laurel-br { bottom: 3px; right: 3px; }

  /* ========== LAYER 3: PAPER PLAQUE ========== */
  .paper-plaque {
    position: relative;
    background: var(--color-paper, #fdfcfa);
    border-radius: 2px;
    padding: 2rem 2.5rem;
    z-index: 1;
    
    /* Inset shadow for display case glass depth */
    box-shadow:
      inset 0 2px 8px rgba(0, 0, 0, 0.06),
      inset 0 0 0 1px rgba(0, 0, 0, 0.04),
      0 2px 8px rgba(0, 0, 0, 0.08);
  }

  /* ========== ANIMATED BACKGROUND BOUNCER ========== */
  .bouncer-layer {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    z-index: 0;
    border-radius: 2px;
  }

  .x-axis-anim {
    position: absolute;
    top: 0;
    left: 0;
    width: 140px; /* Bouncer size */
    height: 100%;
    animation: bounce-x 13s linear infinite alternate;
  }

  .y-axis-anim {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 140px;
    animation: bounce-y 17s linear infinite alternate;
  }

  .bouncer-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    opacity: 0.26;
    animation: spin 20s linear infinite;
    mix-blend-mode: multiply; /* Blends nicely into paper */
    filter: sepia(0.5) contrast(0.9); /* Vintage tint */
  }

  .plaque-content-layer {
    position: relative;
    z-index: 2;
  }

  @keyframes bounce-x {
    from { left: 0; }
    to { left: calc(100% - 140px); }
  }

  @keyframes bounce-y {
    from { top: 0; }
    to { top: calc(100% - 140px); }
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  @media (prefers-reduced-motion: reduce) {
    .x-axis-anim, .y-axis-anim, .bouncer-img {
      animation: none;
    }
    .bouncer-img {
      opacity: 0.08;
      transform: rotate(15deg);
      position: absolute;
      right: 1rem;
      bottom: 1rem;
    }
  }

  /* ========== EXHIBIT HEADER ========== */
  .exhibit-header {
    text-align: center;
    margin-bottom: 1.5rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid var(--color-border, #e5e7eb);
  }

  .exhibit-label {
    display: block;
    font-family: var(--font-family-sans, 'Inter', sans-serif);
    font-size: 0.6rem;
    font-weight: 600;
    letter-spacing: 0.25em;
    text-transform: uppercase;
    color: var(--color-ink-muted, #6b7280);
    margin-bottom: 0.25rem;
  }

  .exhibit-title {
    font-family: var(--font-family-serif, 'Cormorant Garamond', serif);
    font-size: 2rem;
    font-weight: 600;
    letter-spacing: 0.15em;
    color: var(--color-ink, #1f2937);
    margin: 0;
    text-transform: uppercase;
  }

  .catalog-number {
    display: block;
    font-family: var(--font-family-sans, 'Inter', sans-serif);
    font-size: 0.55rem;
    font-weight: 500;
    letter-spacing: 0.2em;
    color: var(--color-ink-faint, #9ca3af);
    margin-top: 0.5rem;
  }

  /* ========== CONTENT BLOCKS ========== */
  .block-label {
    display: block;
    font-family: var(--font-family-sans, 'Inter', sans-serif);
    font-size: 0.6rem;
    font-weight: 600;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--color-ink-muted, #6b7280);
    margin-bottom: 0.5rem;
    padding-left: 0.75rem;
    border-left: 2px solid var(--metal-gold);
  }

  .curator-block {
    margin-bottom: 1.25rem;
  }

  .curator-summary {
    font-family: var(--font-family-serif, 'Cormorant Garamond', serif);
    font-size: 1rem;
    font-style: italic;
    line-height: 1.7;
    color: var(--color-ink-soft, #374151);
    margin: 0;
  }

  /* Espresso quote as catalog note */
  .catalog-quote {
    position: relative;
    margin: 1.25rem 0;
    padding: 0.75rem 1rem;
    background: linear-gradient(
      90deg,
      rgba(201, 162, 39, 0.06) 0%,
      rgba(201, 162, 39, 0.02) 100%
    );
    border-left: 3px solid var(--metal-gold);
    border-radius: 0 2px 2px 0;
  }

  .catalog-quote .quote-mark {
    font-family: var(--font-family-serif);
    font-size: 1.5rem;
    color: var(--metal-gold);
    line-height: 0;
    vertical-align: middle;
  }

  .catalog-quote {
    font-family: var(--font-family-serif);
    font-size: 0.95rem;
    font-style: italic;
    color: var(--color-ink-soft, #374151);
  }

  .quote-cite {
    display: block;
    font-family: var(--font-family-sans);
    font-size: 0.6rem;
    font-style: normal;
    letter-spacing: 0.1em;
    color: var(--color-ink-faint, #9ca3af);
    margin-top: 0.5rem;
  }

  /* Known For list */
  .known-for-block {
    margin-bottom: 1.25rem;
  }

  .known-for-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.5rem 1rem;
  }

  .known-for-item {
    font-family: var(--font-family-sans);
    font-size: 0.8rem;
    color: var(--color-ink, #1f2937);
    padding-left: 1rem;
    position: relative;
  }

  .known-for-item::before {
    content: "◆";
    position: absolute;
    left: 0;
    color: var(--metal-gold);
    font-size: 0.5rem;
    top: 0.3em;
  }

  /* Visitor Advisory */
  .advisory-block {
    margin-bottom: 1.5rem;
    padding: 0.75rem;
    background: rgba(0, 0, 0, 0.02);
    border-radius: 4px;
  }

  .advisory-text {
    font-family: var(--font-family-sans);
    font-size: 0.8rem;
    font-style: italic;
    line-height: 1.6;
    color: var(--color-ink-muted, #6b7280);
    margin: 0;
  }

  /* ========== CTA ROW ========== */
  .cta-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1rem;
    padding-top: 1rem;
    border-top: 1px solid var(--color-border, #e5e7eb);
  }

  .cta-button {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.6rem 1.25rem;
    font-family: var(--font-family-sans);
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    text-decoration: none;
    border-radius: 2px;
    transition: 
      transform var(--transition-smooth, 0.2s ease),
      box-shadow var(--transition-smooth, 0.2s ease),
      background-color var(--transition-smooth, 0.2s ease);
  }

  .cta-icon {
    font-size: 0.9em;
  }

  .cta-primary {
    background: linear-gradient(
      145deg,
      var(--metal-gold-light) 0%,
      var(--metal-gold) 50%,
      var(--metal-gold-dark) 100%
    );
    color: #1a1a1a;
    box-shadow: 
      0 2px 8px rgba(139, 105, 20, 0.3),
      inset 0 1px 0 rgba(255, 255, 255, 0.3);
  }

  .cta-primary:hover {
    transform: translateY(-1px);
    box-shadow: 
      0 4px 12px rgba(139, 105, 20, 0.4),
      inset 0 1px 0 rgba(255, 255, 255, 0.4);
  }

  .cta-secondary {
    background: var(--color-paper-dark, #edeae4);
    color: var(--color-ink, #1f2937);
    border: 1px solid var(--color-border, #e5e7eb);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
  }

  .cta-secondary:hover {
    background: var(--color-paper-edge, #f5f3ef);
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  }

  .cta-link {
    font-family: var(--font-family-sans);
    font-size: 0.7rem;
    color: var(--color-ink-muted, #6b7280);
    text-decoration: none;
    margin-left: auto;
    transition: color var(--transition-smooth, 0.2s ease);
  }

  .cta-link:hover {
    color: var(--metal-gold);
  }

  /* ========== GALLERY LABEL ========== */
  .gallery-label {
    position: absolute;
    bottom: 2px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 3;
  }

  .label-text {
    display: inline-block;
    font-family: var(--font-family-sans);
    font-size: 0.45rem;
    font-weight: 500;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--metal-gold-light);
    background: linear-gradient(
      180deg,
      var(--metal-bronze-dark) 0%,
      var(--metal-bronze) 100%
    );
    padding: 2px 10px;
    border-radius: 1px;
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.2),
      inset 0 1px 0 rgba(255, 255, 255, 0.15);
  }

  /* ========== RESPONSIVE ========== */
  @media (max-width: 768px) {
    .museum-exhibit {
      --exhibit-frame-width: 10px;
      padding: 1rem;
    }

    .paper-plaque {
      padding: 1.5rem 1.25rem;
    }

    .exhibit-title {
      font-size: 1.5rem;
    }

    .curator-summary {
      font-size: 0.9rem;
    }

    .known-for-list {
      grid-template-columns: 1fr;
    }

    .known-for-item {
      font-size: 0.75rem;
    }

    .cta-row {
      flex-direction: column;
      align-items: stretch;
      gap: 0.5rem;
    }

    .cta-button {
      justify-content: center;
    }

    .cta-link {
      margin-left: 0;
      text-align: center;
    }

    .laurel {
      width: 20px;
      height: 20px;
      opacity: 0.5;
    }
  }

  @media (max-width: 480px) {
    .museum-exhibit {
      --exhibit-frame-width: 8px;
      padding: 0.5rem;
    }

    .paper-plaque {
      padding: 1.25rem 1rem;
    }

    .exhibit-title {
      font-size: 1.25rem;
      letter-spacing: 0.1em;
    }

    .catalog-quote {
      padding: 0.5rem 0.75rem;
    }
  }

  /* Large screens */
  @media (min-width: 1024px) {
    .museum-exhibit {
      --exhibit-frame-width: 18px;
      padding: 2.5rem;
    }

    .paper-plaque {
      padding: 2.5rem 3rem;
    }

    .exhibit-title {
      font-size: 2.25rem;
    }
  }

  .museum-exhibit:global(.folio-exhibit) { width: 100%; min-width: 0; max-width: none; padding: 0; perspective: none; }
  .museum-exhibit:global(.folio-exhibit) .gilded-frame {
    margin: 0; padding: 0.6rem; border: 0; border-radius: 0; background: #151c30;
    box-shadow: 0 5px 0 #dfd2bf; transform: none !important;
  }
  .museum-exhibit:global(.folio-exhibit) :is(.velvet-backdrop, .frame-bevel, .frame-texture, .frame-glint, .laurel) { display: none; }
  .museum-exhibit:global(.folio-exhibit) .paper-plaque { background: #faf3e6; color: #151c30; border: 0; border-radius: 0; }
  .museum-exhibit:global(.folio-exhibit) .exhibit-title { font: 400 clamp(1.9rem, 4vw, 3.1rem)/1 ETBook, Georgia, serif; color: #151c30; letter-spacing: -0.032em; }
  .museum-exhibit:global(.folio-exhibit) :is(.catalog-number, .block-label, .advisory-text, .quote-cite) { color: #564b49; }
  .museum-exhibit:global(.folio-exhibit) .cta-primary { min-height: 44px; color: #f0e8d8; background: #151c30; border-radius: 0; transform: none; box-shadow: none; }
  .museum-exhibit:global(.folio-exhibit) .gallery-label { background: #151c30; color: #f0e8d8; box-shadow: none; }
</style>
