<script lang="ts">
  import { reveal } from "$lib/motion/reveal";
  import { SketchLine, MarginNote, PaletteStrip } from "$lib/effects";
  import SectionDecor from "$lib/comp/decor/SectionDecor.svelte";

  interface GalleryItem {
    id: number;
    src?: string;
    alt: string;
    caption?: string;
    size?: "small" | "medium-h" | "medium-v" | "large";
  }

  interface Props {
    title?: string;
    items?: GalleryItem[];
    class?: string;
  }

  let {
    title = "Gallery",
    items = [],
    class: className = "",
  }: Props = $props();

  // Filter categories (placeholders)
  const filterTabs = ["All", "Sketch", "Digital", "Fan Art"];
  let activeFilter = $state("All");

  // Deterministic positioning for scattered layout
  function getLayoutStyle(index: number, total: number): { rotation: number; offsetX: number; offsetY: number } {
    const seed = (index * 7 + 13) % 17;
    const rotation = (seed - 8) * 0.5; // -4 to +4 degrees
    const offsetX = ((index * 11) % 5) * 4 - 8; // slight horizontal scatter
    const offsetY = ((index * 13) % 7) * 3 - 9; // slight vertical scatter
    return { rotation, offsetX, offsetY };
  }

  // Determine if item should be featured (first large one or random)
  function isFeatured(index: number): boolean {
    return index === 0 || (items.length > 5 && index === 3);
  }
</script>

<section id="gallery" class="gallery-section {className}" style="view-transition-name: section-gallery">
  <!-- Section decor background layer -->
  <SectionDecor variant="gallery" density="med" />

  <div class="gallery-container">
    <!-- Header with filter tabs -->
    <div class="gallery-header" use:reveal={{ delay: 100 }}>
      <div class="header-left">
        <h2 class="gallery-title font-serif">
          {title}
          <SketchLine mode="underline" delay={200} color="var(--color-ink-muted)" />
        </h2>
        <p class="gallery-subtitle font-sans">Fan art & memories from who knows where</p>
      </div>
      
      <!-- Curreentyl filter tabs will be disabled and left as 'possible' idea, since there's no way to filter the prints -->
      <!-- Filter tabs styled as index tabs -->
      <!-- <div class="filter-tabs" role="tablist">
        {#each filterTabs as tab, i}
          <button
            class="filter-tab font-sans"
            class:active={activeFilter === tab}
            onclick={() => activeFilter = tab}
            role="tab"
            aria-selected={activeFilter === tab}
            use:reveal={{ delay: 200 + (i * 50), y: -5 }}
          >
            {tab}
          </button>
        {/each}
      </div> -->
    </div>

    <!-- Icy Silver Glass Wall -->
    <div class="pinboard-wall" data-cursor-tool use:reveal={{ delay: 300, y: 30 }}>
      <!-- Glassy Drips Layer -->
      <div class="glassy-drips" aria-hidden="true">
        {#each Array(6) as _, i}
          <div 
            class="ice-drip" 
            style="
              --left: {15 + i * 15}%; 
              --delay: {i * 0.7}s; 
              --len: {80 + (i % 3) * 60}px;
            "
          ></div>
        {/each}
      </div>

      <!-- Frost texture hint -->
      <div class="frost-texture" aria-hidden="true"></div>
      
      <!-- Washi tape decoration (Icy Variant) -->
      <div class="washi-strip washi-top" aria-hidden="true"></div>

      <!-- Palette strip visual separator -->
      <div class="gallery-palette-row">
        <PaletteStrip size="sm" delay={250} />
      </div>

      <div class="prints-scatter">
        {#each items as item, i}
          {@const layout = getLayoutStyle(i, items.length)}
          {@const featured = isFeatured(i)}
          <div
            class="print-card"
            class:featured={featured}
            class:size-large={item.size === 'large' || featured}
            class:size-medium-h={item.size === 'medium-h'}
            class:size-medium-v={item.size === 'medium-v'}
            style="--rotation: {layout.rotation}deg; --offset-x: {layout.offsetX}px; --offset-y: {layout.offsetY}px"
            use:reveal={{ 
              delay: 400 + (Math.min(i, 10) * 80), 
              rotate: layout.rotation,
              scale: 0.92,
              y: 20
            }}
          >
            <!-- Tape corners -->
            <div class="tape-corner tape-tl" style="--tape-rotation: {-5 + (i % 3)}deg"></div>
            <div class="tape-corner tape-tr" style="--tape-rotation: {3 + (i % 4)}deg"></div>
            
            <div class="print-image">
              {#if item.src}
                <img 
                  src={item.src} 
                  alt={item.alt}
                  class="gallery-img"
                  loading="lazy"
                  decoding="async"
                />
              {:else}
                <div class="image-placeholder">
                  <span class="placeholder-icon">🎨</span>
                </div>
              {/if}
            </div>

            {#if item.caption}
            <!-- <span class="print-caption font-sans">{item.caption}</span> -->
            {/if}
          </div>
        {/each}
      </div>

      <!-- Washi tape strip decoration at bottom -->
      <div class="washi-strip washi-bottom" aria-hidden="true"></div>
      
      <!-- Scribble margin note -->
      <MarginNote text="(art crimes in progress)" position="bottom-right" delay={700} />
    </div>
  </div>
</section>

<style>
  .gallery-section {
    padding: 4rem 1rem;
    background: transparent;
    position: relative;
    overflow: hidden;
  }

  .gallery-container {
    max-width: 1100px;
    margin: 0 auto;
  }

  /* Header with title and filter tabs */
  .gallery-header {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    margin-bottom: 1.5rem;
  }

  @media (min-width: 768px) {
    .gallery-header {
      flex-direction: row;
      justify-content: space-between;
      align-items: flex-end;
    }
  }

  .header-left {
    flex: 1;
  }

  .gallery-title {
    font-size: 1.75rem;
    font-weight: 600;
    color: var(--color-ink);
    margin: 0 0 0.25rem 0;
    position: relative;
    display: inline-block;
  }

  .gallery-subtitle {
    font-size: 0.8rem;
    color: var(--color-ink-muted);
    margin: 0;
  }

  /* Filter tabs styled as index tabs */
  .filter-tabs {
    display: flex;
    gap: 0.25rem;
  }

  .filter-tab {
    padding: 0.375rem 0.875rem;
    font-size: 0.7rem;
    font-weight: 500;
    letter-spacing: 0.03em;
    color: var(--color-ink-muted);
    background: var(--color-paper-edge);
    border: 1px solid var(--color-border);
    border-bottom: none;
    border-radius: 4px 4px 0 0;
    cursor: pointer;
    transition: all var(--transition-smooth);
    position: relative;
  }

  .filter-tab::after {
    content: '';
    position: absolute;
    bottom: -1px;
    left: 0;
    right: 0;
    height: 2px;
    background: var(--color-paper);
    opacity: 0;
    transition: opacity var(--transition-smooth);
  }

  .filter-tab:hover {
    background: var(--color-paper);
    color: var(--color-ink);
  }

  .filter-tab.active {
    background: var(--color-paper);
    color: var(--color-ink);
    border-color: var(--color-border);
  }

  .filter-tab.active::after {
    opacity: 1;
  }

  /* Icy Silver Glass Slab */
  .pinboard-wall {
    position: relative;
    background: linear-gradient(
      165deg, 
      rgba(220, 230, 240, 0.25) 0%, 
      rgba(200, 210, 220, 0.1) 40%,
      rgba(180, 190, 210, 0.15) 100%
    );
    backdrop-filter: blur(34px) saturate(140%) contrast(110%);
    -webkit-backdrop-filter: blur(34px) saturate(140%) contrast(110%);
    
    /* Chrome/Silver Rim */
    border: 1.5px solid rgba(255, 255, 255, 0.5);
    border-top: 2px solid rgba(255, 255, 255, 0.7);
    border-left: 2px solid rgba(255, 255, 255, 0.6);
    border-radius: 32px;
    
    padding: 3.5rem 2.5rem;
    min-height: 520px;
    
    /* Silver-Blue Shadow Depth */
    box-shadow: 
      0 10px 20px rgba(80, 100, 120, 0.05),
      0 30px 60px rgba(60, 80, 100, 0.1),
      0 50px 100px rgba(40, 60, 90, 0.08),
      inset 0 0 0 1px rgba(255, 255, 255, 0.2),
      inset 0 2px 4px rgba(255, 255, 255, 0.4);
      
    overflow: hidden;
    transform: perspective(2000px) rotateX(1.5deg) rotateY(-0.8deg);
    transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.6s ease;
    will-change: transform, backdrop-filter;
  }

  /* Glassy Drips System */
  .glassy-drips {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 100%;
    pointer-events: none;
    z-index: 1;
  }

  .ice-drip {
    position: absolute;
    top: -5px;
    left: var(--left);
    width: 6px;
    height: var(--len);
    background: linear-gradient(to bottom, 
      rgba(255, 255, 255, 0.6), 
      rgba(180, 210, 240, 0.4) 80%,
      rgba(255, 255, 255, 0)
    );
    border-radius: 0 0 10px 100px;
    opacity: 0.4;
    filter: blur(1px);
    animation: ice-flow 6s ease-in-out infinite alternate;
    animation-delay: var(--delay);
    box-shadow: 1px 0 2px rgba(255, 255, 255, 0.2);
  }

  @keyframes ice-flow {
    0% { transform: scaleY(0.9); opacity: 0.3; }
    100% { transform: scaleY(1.1); opacity: 0.6; }
  }

  /* Silver Flash / Sheen */
  .pinboard-wall::before {
    content: "";
    position: absolute;
    top: -100%;
    left: -100%;
    width: 300%;
    height: 300%;
    background: linear-gradient(
      135deg, 
      rgba(255, 255, 255, 0) 0%,
      rgba(255, 255, 255, 0) 48%,
      rgba(255, 255, 255, 0.3) 50%,
      rgba(255, 255, 255, 0) 52%,
      rgba(255, 255, 255, 0) 100%
    );
    pointer-events: none;
    z-index: 2;
    transition: transform 0.7s var(--transition-bounce);
  }

  /* Frost Grain Overlay */
  .frost-texture {
    position: absolute;
    inset: 0;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)' opacity='0.05'/%3E%3C/svg%3E");
    opacity: 0.15;
    pointer-events: none;
    z-index: 0;
  }

  @media (hover: hover) and (pointer: fine) {
    .pinboard-wall:hover {
      transform: perspective(2000px) rotateX(0deg) rotateY(0deg) translateY(-10px) scale(1.002);
      box-shadow: 
        0 40px 80px rgba(50, 70, 100, 0.15),
        0 60px 120px rgba(30, 50, 80, 0.1),
        inset 0 0 0 1px rgba(255, 255, 255, 0.3);
    }
    
    .pinboard-wall:hover::before {
      transform: translate(30%, 30%);
    }
  }

  /* Fallback */
  @supports not (backdrop-filter: blur(1px)) {
    .pinboard-wall {
      background: var(--color-paper);
      border-color: var(--color-border);
      transform: none !important;
    }
  }

  /* Gallery palette row depth */
  .gallery-palette-row {
    display: flex;
    justify-content: center;
    margin-bottom: 2.5rem;
    position: relative;
    z-index: 5;
    filter: drop-shadow(0 2px 4px rgba(0,0,0,0.1));
  }

  /* Washi tape decorations - Icy Crystal */
  .washi-strip {
    position: absolute;
    left: 10%;
    width: 140px;
    height: 14px;
    background: linear-gradient(90deg, 
      rgba(255, 255, 255, 0.4) 0%,
      rgba(200, 225, 255, 0.6) 20%, 
      rgba(255, 255, 255, 0.3) 50%,
      rgba(200, 225, 255, 0.6) 80%,
      rgba(255, 255, 255, 0.4) 100%
    );
    backdrop-filter: blur(6px);
    border: 1px solid rgba(255, 255, 255, 0.5);
    box-shadow: 0 2px 10px rgba(80, 120, 160, 0.1);
    z-index: 10;
  }

  .washi-top {
    top: 12px;
    transform: rotate(-1.5deg);
  }

  .washi-bottom {
    bottom: 12px;
    left: auto;
    right: 15%;
    transform: rotate(1.2deg);
    background: linear-gradient(90deg, 
      rgba(179, 229, 252, 0.4) 0%, 
      rgba(179, 229, 252, 0.25) 50%,
      rgba(179, 229, 252, 0.4) 100%
    );
  }

  /* Scattered prints grid */
  .prints-scatter {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-auto-rows: 180px;
    gap: 1.5rem;
    position: relative;
    z-index: 1;
  }

  @media (min-width: 768px) {
    .prints-scatter {
      grid-template-columns: repeat(4, 1fr);
      grid-auto-rows: 200px;
    }
  }

  /* Individual print cards */
  .print-card {
    position: relative;
    background: var(--color-paper);
    padding: 6px;
    border: 1px solid var(--color-border);
    box-shadow: var(--shadow-sticky);
    transform: rotate(var(--rotation, 0deg)) translate(var(--offset-x, 0), var(--offset-y, 0));
    transition: transform var(--transition-bounce), box-shadow var(--transition-smooth), z-index 0s;
    cursor: pointer;
    z-index: 1;
  }

  .print-card:hover {
    transform: rotate(0deg) scale(1.03) translateY(-4px);
    box-shadow: var(--shadow-lift);
    z-index: 10;
  }

  /* Tape corners */
  .tape-corner {
    position: absolute;
    width: 36px;
    height: 14px;
    background: linear-gradient(135deg, 
      rgba(255,255,255,0.7) 0%, 
      rgba(248,246,242,0.85) 50%, 
      rgba(255,255,255,0.6) 100%
    );
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
    z-index: 5;
    transform: rotate(var(--tape-rotation, 0deg));
    opacity: 0.85;
    transition: opacity var(--transition-smooth);
  }

  .tape-tl {
    top: -5px;
    left: 10%;
  }

  .tape-tr {
    top: -5px;
    right: 10%;
  }

  .print-card:hover .tape-corner {
    opacity: 1;
  }

  /* Size variants */
  .print-card.size-large,
  .print-card.featured {
    grid-column: span 2;
    grid-row: span 2;
  }

  .print-card.size-medium-h {
    grid-column: span 2;
  }

  .print-card.size-medium-v {
    grid-row: span 2;
  }

  .print-image {
    width: 100%;
    height: 100%;
    overflow: hidden;
    border-radius: 1px;
  }

  .gallery-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    transition: transform var(--transition-smooth);
  }

  .print-card:hover .gallery-img {
    transform: scale(1.02);
  }

  .image-placeholder {
    width: 100%;
    height: 100%;
    background: linear-gradient(135deg, var(--color-paper-dark) 0%, var(--color-paper-edge) 100%);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .placeholder-icon {
    font-size: 2rem;
    opacity: 0.25;
  }

  .print-caption {
    display: block;
    font-size: 0.65rem;
    color: var(--color-ink-muted);
    text-align: center;
    margin-top: 4px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Responsive */
  @media (max-width: 640px) {
    .prints-scatter {
      grid-template-columns: repeat(2, 1fr);
      grid-auto-rows: 150px;
      gap: 1rem;
    }

    .print-card.size-large,
    .print-card.featured {
      grid-column: span 2;
      grid-row: span 1;
    }

    .pinboard-wall {
      padding: 1.5rem 1rem;
    }

    .washi-strip {
      width: 80px;
      height: 12px;
    }

    .tape-corner {
      width: 28px;
      height: 12px;
    }
  }

  @media (min-width: 1024px) {
    .pinboard-wall {
      padding: 2.5rem 2rem;
    }

    .prints-scatter {
      gap: 2rem;
    }
  }
</style>
