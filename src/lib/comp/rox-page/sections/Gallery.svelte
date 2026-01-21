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
    background: var(--color-paper);
    position: relative;
  }

  .gallery-container {
    max-width: 1000px;
    margin: 0 auto;
  }

  .gallery-title {
    font-size: 1.75rem;
    font-weight: 600;
    color: var(--color-ink);
    text-align: center;
    margin: 0 0 0.5rem 0;
  }

  .gallery-subtitle {
    font-size: 0.8rem;
    color: var(--color-ink-muted);
    text-align: center;
    margin: 0 0 2rem 0;
  }

  .polaroid-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    grid-auto-rows: 180px;
    gap: 1.25rem;
    padding: 0.5rem;
  }

  .polaroid-frame {
    background: var(--color-paper);
    padding: 6px 6px 24px;
    border: 1px solid var(--color-border);
    box-shadow: var(--shadow-sticky);
    cursor: pointer;
    transform: rotate(var(--rotation, 0deg));
    transition:
      transform var(--transition-bounce),
      box-shadow var(--transition-smooth);
    display: flex;
    flex-direction: column;
    overflow: visible;
    position: relative;
  }

  /* Tape on top corners */
  .polaroid-frame::before {
    content: '';
    position: absolute;
    top: -6px;
    left: 15%;
    width: 32px;
    height: 14px;
    background: linear-gradient(135deg, rgba(255,255,255,0.6) 0%, rgba(245,243,239,0.8) 50%, rgba(255,255,255,0.5) 100%);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
    transform: rotate(-3deg);
    z-index: 5;
    opacity: 0.9;
  }

  /* Variations - simplified for notebook theme */
  .theme-classic { border-radius: 2px; }
  .theme-ink { border-radius: 0; border-left: 2px solid var(--color-accent-coral); }
  .theme-warm { border-radius: 3px; }
  .theme-accent { border-radius: 2px; border: 1px dashed var(--color-border); }
  .theme-gold { border-radius: 2px; border-bottom: 2px solid var(--color-accent-lavender); }
  .theme-mist { border-radius: 2px; border-top: 2px solid var(--color-rule-blue); }
  .theme-nature { border-radius: 2px; border-right: 2px solid var(--color-swatch-green); }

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
    transform: rotate(0deg) scale(1.02) translateY(-2px);
    box-shadow: var(--shadow-lift);
    z-index: 10;
  }

  .polaroid-frame:hover .gallery-img {
    transform: scale(1.03);
  }

  .polaroid-frame:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 4px;
  }

  .polaroid-image {
    flex: 1;
    width: 100%;
    overflow: hidden;
    position: relative;
    border-radius: 1px;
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
      var(--color-paper-dark) 0%,
      var(--color-paper-edge) 100%
    );
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .placeholder-icon {
    font-size: 2rem;
    opacity: 0.3;
  }

  .polaroid-caption {
    font-size: 0.7rem;
    color: var(--color-ink-muted);
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-top: 4px;
  }

  @media (max-width: 768px) {
    .polaroid-grid {
      grid-template-columns: repeat(2, 1fr);
      grid-auto-rows: 160px;
      gap: 1rem;
    }
    
    .polaroid-frame::before {
      width: 28px;
      height: 12px;
    }
  }
</style>
