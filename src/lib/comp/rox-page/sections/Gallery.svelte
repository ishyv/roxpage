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
        <div
          class="polaroid-frame size-{item.size || 'small'} theme-{theme.name} paper-surface depth-2 paper-tilt"
          style="--rotation: {baseRot}deg; --card-accent: {theme.color}; --card-bg: {theme.bg}"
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
        </div>
      {/each}
    </div>
  </div>
</section>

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

  .polaroid-frame:hover .gallery-img {
    transform: scale(1.05);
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
    transition: transform var(--transition-smooth);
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

  @media (max-width: 768px) {
    .polaroid-grid {
      grid-template-columns: repeat(2, 1fr);
      grid-auto-rows: 180px;
      gap: 1rem;
    }
  }
</style>
