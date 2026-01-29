<script lang="ts">
  import { reveal } from "$lib/motion/reveal";
  import { vtName } from "$lib/transitions/viewTransitions";
  import ResponsiveImage from "$lib/ui/ResponsiveImage.svelte";
  import type { GalleryPreviewProps } from "./gallery.model";

  let {
    items = [],
    maxItems = 4,
    class: className = "",
  }: GalleryPreviewProps = $props();

  // Show only the first few items (featured)
  const previewItems = $derived(items.slice(0, maxItems));

  let brokenItems = $state<Record<string, boolean>>({});
  const brokenCount = $derived(Object.keys(brokenItems).length);

  function markBroken(id: string) {
    if (!brokenItems[id]) {
      brokenItems = { ...brokenItems, [id]: true };
    }
  }

  $effect(() => {
    const ids = new Set(previewItems.map(item => item.id));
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
</script>

<section id="gallery" class="gallery-preview-section {className}">
  <div class="gallery-container">
    <!-- Simplified header -->
    <div class="gallery-header" use:reveal={{ delay: 100 }}>
      <h2 class="gallery-title font-serif">
        <a href="#gallery" class="section-anchor" aria-label="Link to Gallery">¶</a>
        Gallery
      </h2>
      <a 
        href="/gallery" 
        class="view-all-link font-sans"
        data-sveltekit-preload-code="hover"
        data-sveltekit-preload-data="hover"
      >View All →</a>
    </div>

    <!-- Lightweight icy glass wall preview -->
    <div 
      class="preview-wall" 
      style="view-transition-name: {vtName('gallery')};"
      use:reveal={{ delay: 200, y: 20 }}
    >
      <!-- Simplified frost texture -->
      <div class="frost-texture" aria-hidden="true"></div>
      
      {#if previewItems.length === 0}
        <div class="preview-empty">
          <span class="empty-icon">🖼️</span>
          <p>No gallery items yet.</p>
        </div>
      {:else}
        {#if brokenCount > 0}
          <div class="preview-warning" role="status">
            Some images could not be loaded.
          </div>
        {/if}

        <!-- Preview grid - simplified, no animations -->
        <div class="preview-grid">
          {#each previewItems as item, i}
            <div
              class="preview-card"
              class:size-large={item.size === 'large'}
              use:reveal={{ delay: 300 + (i * 60), scale: 0.95 }}
            >
              <!-- Tape corners -->
              <div class="tape-corner tape-tl"></div>
              <div class="tape-corner tape-tr"></div>
              
              <div class="preview-image">
                {#if item.fallbackSrc || item.src || item.remoteUrl}
                  {@const imageData = item.remoteUrl 
                    ? { ...item, fallbackSrc: item.remoteUrl, src: item.remoteUrl }
                    : item
                  }
                  <ResponsiveImage
                    image={imageData}
                    class="preview-img"
                    loading="lazy"
                    decoding="async"
                    sizes="(max-width: 768px) 46vw, 260px"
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

      <div class="preview-overlay">
        <a 
          href="/gallery" 
          class="overlay-link"
          data-sveltekit-preload-code="hover"
          data-sveltekit-preload-data="hover"
        >
          <span class="overlay-text">See Full Gallery</span>
        </a>
      </div>
    </div>
  </div>
</section>

<style>
  .gallery-preview-section {
    padding: 3rem 1rem;
    background: transparent;
    position: relative;
  }

  .gallery-container {
    max-width: 1100px;
    margin: 0 auto;
  }

  /* Header */
  .gallery-header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 1.5rem;
  }

  .gallery-title {
    font-size: 2.4rem;
    font-weight: 600;
    color: var(--color-ink);
    margin: 0;
    display: inline-flex;
    align-items: baseline;
    gap: 0.5rem;
  }

  .view-all-link {
    font-size: 0.875rem;
    color: var(--color-accent-coral);
    text-decoration: none;
    font-weight: 500;
    transition: color var(--transition-smooth);
  }

  .view-all-link:hover {
    color: var(--color-ink);
  }

  /* Simplified icy glass wall */
  .preview-wall {
    position: relative;
    background: linear-gradient(
      165deg, 
      rgba(220, 230, 240, 0.25) 0%, 
      rgba(200, 210, 220, 0.1) 40%,
      rgba(180, 190, 210, 0.15) 100%
    );
    backdrop-filter: blur(34px) saturate(140%) contrast(110%);
    -webkit-backdrop-filter: blur(34px) saturate(140%) contrast(110%);
    
    border: 1.5px solid rgba(255, 255, 255, 0.5);
    border-top: 2px solid rgba(255, 255, 255, 0.7);
    border-left: 2px solid rgba(255, 255, 255, 0.6);
    border-radius: 32px;
    
    padding: 2.5rem 2rem;
    min-height: 400px;
    
    box-shadow: 
      0 10px 20px rgba(80, 100, 120, 0.05),
      0 30px 60px rgba(60, 80, 100, 0.1),
      0 50px 100px rgba(40, 60, 90, 0.08),
      inset 0 0 0 1px rgba(255, 255, 255, 0.2),
      inset 0 2px 4px rgba(255, 255, 255, 0.4);
      
    overflow: hidden;
    transform: perspective(2000px) rotateX(1.5deg) rotateY(-0.8deg);
    transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  /* Frost Texture */
  .frost-texture {
    position: absolute;
    inset: 0;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)' opacity='0.05'/%3E%3C/svg%3E");
    opacity: 0.15;
    pointer-events: none;
    z-index: 0;
  }

  /* Preview grid - simpler than full gallery */
  .preview-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    grid-auto-rows: 180px;
    gap: 1rem;
    position: relative;
    z-index: 1;
  }

  .preview-warning {
    margin: 0 0 1rem 0;
    padding: 0.625rem 0.875rem;
    border-radius: 8px;
    background: linear-gradient(
      135deg,
      color-mix(in oklab, var(--color-note-bg) 90%, transparent) 0%,
      color-mix(in oklab, var(--color-note-bg-strong) 90%, transparent) 100%
    );
    border: 1px solid color-mix(in oklab, var(--color-note-border) 50%, transparent);
    color: var(--color-ink);
    font-size: 0.8rem;
    text-align: center;
  }

  .preview-empty {
    min-height: 200px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    color: var(--color-ink-muted);
    text-align: center;
  }

  .preview-empty .empty-icon {
    font-size: 2rem;
    opacity: 0.6;
  }

  @media (min-width: 768px) {
    .preview-grid {
      grid-template-columns: repeat(4, 1fr);
      grid-auto-rows: 200px;
      gap: 1.5rem;
    }
  }

  /* Preview cards */
  .preview-card {
    position: relative;
    background: var(--color-paper);
    padding: 6px;
    border: 1px solid var(--color-border);
    box-shadow: var(--shadow-sticky);
    transition: transform var(--transition-smooth), box-shadow var(--transition-smooth);
    cursor: pointer;
  }

  .preview-card.size-large {
    grid-column: span 2;
    grid-row: span 2;
  }

  .preview-card:hover {
    transform: scale(1.02) translateY(-2px);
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
    opacity: 0.85;
  }

  .tape-tl {
    top: -5px;
    left: 10%;
  }

  .tape-tr {
    top: -5px;
    right: 10%;
  }

  .preview-image {
    width: 100%;
    height: 100%;
    overflow: hidden;
    border-radius: 1px;
  }

  .preview-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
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

  /* Overlay */
  .preview-overlay {
    position: absolute;
    bottom: 1.5rem;
    left: 50%;
    transform: translateX(-50%);
    z-index: 2;
  }

  .overlay-link {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1.5rem;
    background: color-mix(in oklab, var(--color-paper) 90%, transparent);
    backdrop-filter: blur(8px);
    border: 1px solid color-mix(in oklab, var(--color-paper) 70%, transparent);
    border-radius: 24px;
    color: var(--color-ink);
    text-decoration: none;
    font-weight: 500;
    font-size: 0.875rem;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    transition: all var(--transition-smooth);
  }

  .overlay-link:hover {
    background: var(--color-accent-coral);
    color: white;
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.15);
  }

  .overlay-text {
    font-family: var(--font-family-sans);
  }

  /* Fallback */
  @supports not (backdrop-filter: blur(1px)) {
    .preview-wall {
      background: var(--color-paper);
      border-color: var(--color-border);
      transform: none !important;
    }
  }

  @media (max-width: 640px) {
    .preview-grid {
      grid-auto-rows: 150px;
    }

    .preview-wall {
      padding: 1.5rem 1rem;
      min-height: 350px;
    }
  }
</style>
