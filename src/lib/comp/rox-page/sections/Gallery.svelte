<script lang="ts">
  import { onMount } from "svelte";
  import { reveal } from "$lib/motion/reveal";

  interface GalleryItem {
    id: number;
    src?: string; // Make optional for backward compat/placeholders if needed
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
    items = [
       // Fallback mock data if empty
    ],
    class: className = "",
  }: Props = $props();



  let lightboxOpen = $state(false);
  let lightboxIndex = $state(0);
  let lightboxEl: HTMLDivElement;

  // Generate deterministic random rotations
  function getRotation(index: number): number {
    const seed = (index * 7 + 13) % 17;
    return (seed - 8) * 0.3; // -2.4 to +2.4 degrees
  }

  const THEMES = [
    { name: 'classic', color: 'var(--color-border)', bg: 'var(--color-paper)' },
    { name: 'ink', color: 'var(--color-ink-blue)', bg: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)' },
    { name: 'warm', color: 'var(--color-leather)', bg: 'linear-gradient(135deg, #faf7f5 0%, #f1e9e2 100%)' },
    { name: 'accent', color: 'var(--color-accent-pink)', bg: 'linear-gradient(135deg, #fff5f5 0%, #ffebeb 100%)' },
    { name: 'gold', color: 'var(--color-gold-foil)', bg: 'linear-gradient(135deg, #fffdf5 0%, #fcf5d1 100%)' },
    { name: 'mist', color: '#667eea', bg: 'linear-gradient(135deg, #f5f7ff 0%, #e8edff 100%)' },
    { name: 'nature', color: '#48bb78', bg: 'linear-gradient(135deg, #f0fff4 0%, #dff6e5 100%)' }
  ];

  function getTheme(index: number) {
    return THEMES[index % THEMES.length];
  }

  function openLightbox(index: number) {
    lightboxIndex = index;
    lightboxOpen = true;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightboxOpen = false;
    document.body.style.overflow = "";
  }

  function nextImage() {
    lightboxIndex = (lightboxIndex + 1) % items.length;
  }

  function prevImage() {
    lightboxIndex = (lightboxIndex - 1 + items.length) % items.length;
  }

  function handleKeydown(e: KeyboardEvent) {
    if (!lightboxOpen) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowRight") nextImage();
    if (e.key === "ArrowLeft") prevImage();
  }

  onMount(() => {
    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  });
</script>

<section id="gallery" class="gallery-section {className}">
  <div class="gallery-container">
    <h2 class="gallery-title font-serif" use:reveal>{title}</h2>
    <p class="gallery-subtitle font-sans" use:reveal={{ delay: 200 }}>
      Fan art & memories from the reading room
    </p>

    <div class="polaroid-grid">
      {#each items as item, i}
        {@const theme = getTheme(i)}
        {@const baseRot = getRotation(i)}
        <button
          class="polaroid-frame size-{item.size || 'small'} theme-{theme.name}"
          style="--rotation: {baseRot}deg; --card-accent: {theme.color}; --card-bg: {theme.bg}"
          onclick={() => openLightbox(i)}
          aria-label="View {item.alt}"
          use:reveal={{ 
            delay: 300 + (Math.min(i, 12) * 60), 
            rotate: baseRot + (i % 2 === 0 ? 2 : -2), 
            scale: 0.95,
            y: 15
          }}
        >
          <div class="polaroid-image">
            {#if item.src}
              <img 
                src={item.src} 
                alt={item.alt}
                class="gallery-img"
                loading="lazy"
                decoding="async"
              />
            {:else}
              <!-- Gradient placeholder -->
              <div class="image-placeholder" style="--hue: {i * 40 + 200}">
                <span class="placeholder-icon">🎨</span>
              </div>
            {/if}
          </div>
        </button>
      {/each}
    </div>
  </div>
</section>

<!-- Lightbox Modal -->
{#if lightboxOpen}
  <div
    class="lightbox-overlay"
    onclick={closeLightbox}
    onkeydown={(e) => e.key === "Enter" && closeLightbox()}
    role="dialog"
    aria-modal="true"
    aria-label="Image lightbox"
    bind:this={lightboxEl}
  >
    <div class="lightbox-content" onclick={(e) => e.stopPropagation()}>
      <button
        class="lightbox-close"
        onclick={closeLightbox}
        aria-label="Close lightbox"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>

      <button
        class="lightbox-nav prev"
        onclick={prevImage}
        aria-label="Previous image"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>

      <div class="lightbox-image-container">
        <div
          class="lightbox-placeholder"
          style="--hue: {lightboxIndex * 40 + 200}"
        >
          <span class="placeholder-text font-sans"
            >{items[lightboxIndex].caption}</span
          >
        </div>
      </div>

      <button
        class="lightbox-nav next"
        onclick={nextImage}
        aria-label="Next image"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>

      <div class="lightbox-counter font-sans">
        {lightboxIndex + 1} / {items.length}
      </div>
    </div>
  </div>
{/if}

<style>
  .gallery-section {
    padding: 4rem 1.5rem;
  }

  .gallery-container {
    max-width: 1000px;
    margin: 0 auto;
  }

  .gallery-title {
    font-size: 2rem;
    font-weight: 600;
    color: var(--color-ink-blue);
    text-align: center;
    margin: 0 0 0.5rem 0;
  }

  .gallery-subtitle {
    font-size: 0.875rem;
    color: var(--color-warm-gray);
    text-align: center;
    margin: 0 0 2.5rem 0;
  }

  .polaroid-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    grid-auto-rows: 200px;
    gap: 1.5rem;
    padding: 1rem;
  }

  .polaroid-frame {
    background: var(--card-bg, var(--color-paper));
    /* Force background to cover the entire area if it's a gradient */
    background-size: cover;
    padding: 0.75rem 0.75rem 2.25rem;
    border: 1px solid var(--color-paper-edge);
    box-shadow: var(--shadow-polaroid);
    cursor: pointer;
    transform: rotate(var(--rotation, 0deg));
    transition:
      transform var(--transition-bounce),
      box-shadow var(--transition-smooth),
      background var(--transition-smooth);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  /* Variations */
  .theme-classic { border-radius: 2px; }
  .theme-ink { border-radius: 0; border-left: 3px solid var(--card-accent); }
  .theme-warm { border-radius: 8px 2px; border-style: double; border-width: 3px; border-color: var(--card-accent); }
  .theme-accent { border-radius: 2px 8px; border: 1px dashed var(--card-accent); }
  .theme-gold { border-radius: 4px; border-bottom: 2px solid var(--card-accent); }

  .polaroid-frame.size-large {
    grid-column: span 2;
    grid-row: span 2;
  }

  .polaroid-frame.size-medium-h {
    grid-column: span 2;
    grid-row: span 1;
  }

  .polaroid-frame.size-medium-v {
    grid-column: span 1;
    grid-row: span 2;
  }

  .polaroid-frame.size-small {
    grid-column: span 1;
    grid-row: span 1;
  }

  .polaroid-frame:hover {
    transform: rotate(0deg) scale(1.02);
    box-shadow: var(--shadow-page-hover);
    z-index: 10;
  }

  .polaroid-frame:focus-visible {
    outline: 2px solid var(--color-sky-blue);
    outline-offset: 4px;
  }

  .polaroid-image {
    flex: 1;
    width: 100%;
    overflow: hidden;
    margin-bottom: 0.5rem;
    position: relative;
  }

  .gallery-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .image-placeholder {
    width: 100%;
    height: 100%;
    background: linear-gradient(
      135deg,
      hsl(var(--hue, 220), 30%, 85%) 0%,
      hsl(calc(var(--hue, 220) + 20), 25%, 75%) 100%
    );
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .placeholder-icon {
    font-size: 2.5rem;
    opacity: 0.5;
  }

  .polaroid-caption {
    font-size: 0.75rem;
    color: var(--color-ink-blue);
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Lightbox */
  .lightbox-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.9);
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .lightbox-content {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .lightbox-close {
    position: absolute;
    top: 1rem;
    right: 1rem;
    width: 48px;
    height: 48px;
    background: transparent;
    border: none;
    color: var(--color-paper);
    cursor: pointer;
    z-index: 1001;
    transition: transform var(--transition-smooth);
  }

  .lightbox-close:hover {
    transform: scale(1.1);
  }

  .lightbox-close svg {
    width: 100%;
    height: 100%;
  }

  .lightbox-nav {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    width: 48px;
    height: 48px;
    background: rgba(255, 255, 255, 0.1);
    border: none;
    border-radius: 50%;
    color: var(--color-paper);
    cursor: pointer;
    transition: background var(--transition-smooth);
  }

  .lightbox-nav:hover {
    background: rgba(255, 255, 255, 0.2);
  }

  .lightbox-nav.prev {
    left: 1rem;
  }
  .lightbox-nav.next {
    right: 1rem;
  }

  .lightbox-nav svg {
    width: 24px;
    height: 24px;
  }

  .lightbox-image-container {
    max-width: 80vw;
    max-height: 80vh;
  }

  .lightbox-placeholder {
    width: 60vw;
    height: 60vh;
    max-width: 800px;
    max-height: 600px;
    background: linear-gradient(
      135deg,
      hsl(var(--hue, 220), 30%, 85%) 0%,
      hsl(calc(var(--hue, 220) + 20), 25%, 75%) 100%
    );
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
  }

  .placeholder-text {
    font-size: 1.25rem;
    color: var(--color-ink-blue);
    opacity: 0.6;
  }

  .lightbox-counter {
    position: absolute;
    bottom: 1rem;
    left: 50%;
    transform: translateX(-50%);
    color: var(--color-paper);
    font-size: 0.875rem;
    opacity: 0.7;
  }

  @media (max-width: 768px) {
    .polaroid-grid {
      grid-template-columns: repeat(2, 1fr);
      grid-auto-rows: 180px;
      gap: 1rem;
    }

    .lightbox-placeholder {
      width: 90vw;
      height: 50vh;
    }
  }
</style>
