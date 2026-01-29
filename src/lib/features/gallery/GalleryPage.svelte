<script lang="ts">
  import { reveal } from "$lib/motion/reveal";
  import { SketchLine, MarginNote, PaletteStrip } from "$lib/effects";
  import { vtName } from "$lib/transitions/viewTransitions";
  import ResponsiveImage from "$lib/ui/ResponsiveImage.svelte";
  import type { GalleryPageProps } from "./gallery.model";

  let {
    title = "Gallery",
    items = [],
    class: className = "",
  }: GalleryPageProps = $props();

  let brokenItems = $state<Record<string, boolean>>({});
  const brokenCount = $derived(Object.keys(brokenItems).length);

  function markBroken(id: string) {
    if (!brokenItems[id]) {
      brokenItems = { ...brokenItems, [id]: true };
    }
  }

  $effect(() => {
    const ids = new Set(items.map(item => item.id));
    const next = { ...brokenItems };
    let changed = false;
    for (const key of Object.keys(next)) {
      if (!ids.has(key)) {
        delete next[key];
        changed = true;
      }
    }
    if (changed) {
      brokenItems = next;
    }
  });

  // Deterministic positioning for scattered layout
  function getLayoutStyle(index: number, total: number): { rotation: number; offsetX: number; offsetY: number } {
    const seed = (index * 7 + 13) % 17;
    const rotation = (seed - 8) * 0.5; // -4 to +4 degrees
    const offsetX = ((index * 11) % 5) * 4 - 8; // slight horizontal scatter
    const offsetY = ((index * 13) % 7) * 3 - 9; // slight vertical scatter
    return { rotation, offsetX, offsetY };
  }

  // Feature only items explicitly marked large by admin size.
  function isFeatured(item: GalleryPageProps['items'][number]): boolean {
    return item.size === 'large';
  }
</script>

<section id="gallery" class="gallery-section {className}">
  <div class="gallery-container">
    <!-- Page hero/header -->
    <div class="page-hero" use:reveal={{ delay: 50 }}>
      <h1 class="page-title font-serif">
        {title}
        <SketchLine mode="underline" delay={150} color="var(--color-ink-muted)" />
      </h1>
      <p class="page-subtitle font-sans">Fan art & memories from who knows where</p>
      <a href="/" class="back-link font-sans">← Back to Home</a>
    </div>

    <!-- Icy Silver Glass Wall -->
    <div 
      class="pinboard-wall" 
      data-cursor-tool 
      style="view-transition-name: {vtName('gallery')};"
      use:reveal={{ delay: 200, y: 30 }}
    >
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

      {#if items.length === 0}
        <div class="gallery-empty">
          <span class="empty-icon">🖼️</span>
          <p>No artwork available yet.</p>
        </div>
      {:else}
        {#if brokenCount > 0}
          <div class="gallery-warning" role="status">
            Some images could not be loaded. They will display placeholders.
          </div>
        {/if}

        <div class="prints-scatter">
          {#each items as item, i}
            {@const layout = getLayoutStyle(i, items.length)}
            {@const featured = isFeatured(item)}
            <div
              class="print-card"
              class:featured={featured}
              class:size-large={item.size === 'large'}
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
                {#if item.fallbackSrc || item.src || item.remoteUrl}
                  {@const imageData = item.remoteUrl 
                    ? { ...item, fallbackSrc: item.remoteUrl, src: item.remoteUrl }
                    : item
                  }
                  <ResponsiveImage
                    image={imageData}
                    class="gallery-img"
                    loading="lazy"
                    decoding="async"
                  sizes={(item.size === 'large' || featured)
                    ? '(max-width: 768px) 92vw, 720px'
                    : '(max-width: 768px) 80vw, 420px'}
                    on:error={() => markBroken(item.id)}
                  />
                {:else}
                  <div class="image-placeholder">
                    <span class="placeholder-icon">🎨</span>
                  </div>
                {/if}
              </div>
            </div>
          {/each}
        </div>
      {/if}

      <!-- Washi tape strip decoration at bottom -->
      <div class="washi-strip washi-bottom" aria-hidden="true"></div>
      
      <!-- Scribble margin note -->
      <MarginNote text="(art crimes in progress)" position="bottom-right" delay={700} />
    </div>
  </div>
</section>

<style>
  .gallery-section {
    padding: 2rem 1rem 4rem;
    background: transparent;
    position: relative;
    min-height: 100vh;
  }

  .gallery-container {
    max-width: 1100px;
    margin: 0 auto;
  }

  /* Page Hero */
  .page-hero {
    margin-bottom: 2.5rem;
    text-align: center;
  }

  .page-title {
    font-size: 2.5rem;
    font-weight: 700;
    color: var(--color-ink);
    margin: 0 0 0.5rem 0;
    position: relative;
    display: inline-block;
  }

  .page-subtitle {
    font-size: 1rem;
    color: var(--color-ink-muted);
    margin: 0 0 1rem 0;
  }

  .back-link {
    display: inline-block;
    font-size: 0.875rem;
    color: var(--color-accent-coral);
    text-decoration: none;
    font-weight: 500;
    margin-top: 0.5rem;
    transition: color var(--transition-smooth);
  }

  .back-link:hover {
    color: var(--color-ink);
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

  .gallery-warning {
    margin: 0 0 1rem 0;
    padding: 0.75rem 1rem;
    border-radius: 8px;
    background: linear-gradient(
      135deg,
      color-mix(in oklab, var(--color-note-bg) 90%, transparent) 0%,
      color-mix(in oklab, var(--color-note-bg-strong) 90%, transparent) 100%
    );
    border: 1px solid color-mix(in oklab, var(--color-note-border) 50%, transparent);
    color: var(--color-ink);
    font-size: 0.85rem;
    text-align: center;
  }

  .gallery-empty {
    min-height: 260px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    color: var(--color-ink-muted);
    text-align: center;
  }

  .gallery-empty .empty-icon {
    font-size: 2rem;
    opacity: 0.6;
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

  .print-card:hover .gallery-img .ri-img {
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

    .page-title {
      font-size: 2rem;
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
