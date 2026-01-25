<!--
  AboutBackdrop.svelte
  
  4-panel tinted background for the About section.
  Uses gallery images with color tint progression: green → pink → blue → warm.
  Subtle, low-opacity, with vignette for readability.
-->
<script lang="ts">
  interface Props {
    class?: string;
  }

  let { class: className = '' }: Props = $props();

  // Image panels - using dedicated about section assets (optimized separately from gallery)
  const panels = [
    { 
      src: '/rox_page_assets/about/panel_1.webp', 
      tint: 'rgba(76, 175, 80, 0.22)' // green-ish
    },
    { 
      src: '/rox_page_assets/about/panel_2.webp', 
      tint: 'rgba(233, 30, 99, 0.18)' // pink/red-ish  
    },
    { 
      src: '/rox_page_assets/about/panel_3.webp', 
      tint: 'rgba(33, 150, 243, 0.20)' // blue-ish
    },
    { 
      src: '/rox_page_assets/about/panel_4.webp', 
      tint: 'rgba(255, 152, 0, 0.18)' // warm brown/orange-ish
    }
  ];
</script>

<div class="about-backdrop {className}" aria-hidden="true">
  <div class="panel-grid">
    {#each panels as panel, i}
      <div 
        class="panel"
        style="--tint: {panel.tint}"
      >
        <img 
          src={panel.src} 
          alt="" 
          class="panel-image"
          loading="lazy"
        />
        <div class="panel-tint"></div>
      </div>
    {/each}
  </div>
  
  <!-- Vignette for readability -->
  <div class="vignette"></div>
</div>

<style>
  .about-backdrop {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    z-index: 0;
    border-radius: inherit;
  }

  .panel-grid {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
  }

  .panel {
    position: relative;
    overflow: hidden;
  }

  .panel-image {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: blur(1.5px) saturate(0.6) brightness(1.05);
    opacity: 0.15;
  }

  /* Subtle position adjustments for visual variety */
  .panel:nth-child(1) .panel-image { object-position: center; }
  .panel:nth-child(2) .panel-image { object-position: 30% center; }
  .panel:nth-child(3) .panel-image { object-position: center; }
  .panel:nth-child(4) .panel-image { object-position: 40% center; }

  .panel-tint {
    position: absolute;
    inset: 0;
    background: var(--tint);
    mix-blend-mode: overlay;
  }

  .vignette {
    position: absolute;
    inset: 0;
    background: radial-gradient(
      ellipse 100% 100% at 50% 50%,
      transparent 20%,
      rgba(250, 248, 245, 0.4) 65%,
      rgba(250, 248, 245, 0.7) 100%
    );
    pointer-events: none;
  }

  /* Reduce intensity on smaller screens for readability */
  @media (max-width: 768px) {
    .panel-image {
      opacity: 0.10;
      filter: blur(2px) saturate(0.5) brightness(1.1);
    }

    .vignette {
      background: radial-gradient(
        ellipse 100% 100% at 50% 50%,
        transparent 10%,
        rgba(250, 248, 245, 0.5) 50%,
        rgba(250, 248, 245, 0.85) 100%
      );
    }
  }

  @media (max-width: 480px) {
    .panel-image {
      opacity: 0.08;
    }
  }
</style>
