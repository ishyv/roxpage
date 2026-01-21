<script lang="ts">
  import { reveal } from "$lib/motion/reveal";
  import { SketchLine, Stamp, MarginNote } from "$lib/effects";

  interface Props {
    class?: string;
  }

  let { class: className = "" }: Props = $props();

  // Sticky notes with different content and styling
  const stickyNotes = [
    { 
      id: "about-main",
      title: "About", 
      content: "No words can describe this elitist, degenerate, award-winning yapper. Luckily, the streams can.",
      color: "yellow",
      size: "large",
      rotation: -1,
      position: "center"
    },
    { 
      id: "likes",
      title: "Likes", 
      content: "BL · Anime · Art crimes · Bad games · Yapping",
      color: "pink",
      size: "medium",
      rotation: 3,
      position: "top-right"
    },
    { 
      id: "fujo",
      title: "BL/Fujo", 
      content: "Certified enthusiast. ∞ chapters read.",
      color: "blue",
      size: "small",
      rotation: -2,
      position: "bottom-left"
    },
    { 
      id: "streams",
      title: "Streams", 
      content: "~2.1 / year (quality over quantity)",
      color: "green",
      size: "small",
      rotation: 2,
      position: "right"
    },
    { 
      id: "fund",
      title: "💸", 
      content: "Give me a million dollars.",
      color: "orange",
      size: "small",
      rotation: -3,
      position: "bottom-right"
    },
  ];

  const tags = ["Fujoshi","Book Hater", "Yumejoshi", "F. Enjoyer", "Beggar", "Girlfailure", "Artist"];
</script>

<section id="about" class="about-section {className}">
  <!-- Section label like a tab -->
  <div class="section-tab" use:reveal={{ delay: 100, y: -10 }}>
    <span class="tab-text font-sans">
      Character Sheet
      <SketchLine mode="underline" delay={300} color="var(--color-ink-muted)" />
    </span>
  </div>

  <div class="about-container">
    <!-- Sticky note cluster - asymmetric layout -->
    <div class="sticky-cluster" data-cursor-tool>
      {#each stickyNotes as note, i}
        <div 
          class="sticky-note sticky-{note.color} sticky-{note.size} pos-{note.position}"
          style="--rotation: {note.rotation}deg"
          use:reveal={{ delay: 200 + (i * 120), y: 20, scale: 0.92 }}
        >
          <!-- Sticky fold effect -->
          <div class="sticky-fold"></div>
          
          {#if note.title !== "💸"}
            <span class="sticky-title font-sans">{note.title}</span>
          {:else}
            <span class="sticky-emoji">{note.title}</span>
          {/if}
          <p class="sticky-content font-sans">{note.content}</p>
          
          <!-- Scribble margin note on the main about card -->
          {#if note.id === "about-main"}
            <MarginNote text="(brb drawing)" position="bottom-right" delay={400 + (i * 120)} />
          {/if}
          {#if note.id === "fujo"}
            <MarginNote text="✓ real" position="top-right" delay={450 + (i * 120)} />
          {/if}
        </div>
      {/each}
    </div>

    <!-- Tags as small torn paper scraps below -->
    <div class="tags-row" use:reveal={{ delay: 800 }}>
      {#each tags as tag, i}
        <span 
          class="tag-scrap font-sans" 
          style="--scrap-rotation: {(i % 2 === 0 ? -1 : 1) * (1 + i * 0.5)}deg"
          use:reveal={{ delay: 900 + (i * 60), scale: 0.9 }}
        >
          {tag}
        </span>
      {/each}
    </div>

    <!-- Decorative paperclip -->
    <div class="paperclip-decoration" aria-hidden="true" use:reveal={{ delay: 1000, rotate: 5 }}>
      <svg viewBox="0 0 24 60" class="paperclip-svg">
        <path d="M12 4 C6 4 4 8 4 14 L4 46 C4 52 8 56 14 56 C20 56 20 52 20 46 L20 18 C20 14 18 12 14 12 C10 12 8 14 8 18 L8 42" 
              fill="none" 
              stroke="var(--color-ink-muted)" 
              stroke-width="1.5"
              stroke-linecap="round"
              opacity="0.3"/>
      </svg>
    </div>
  </div>
</section>

<style>
  .about-section {
    padding: 3rem 1rem 4rem;
    position: relative;
    overflow: visible;
  }

  /* Section tab at top */
  .section-tab {
    position: absolute;
    top: 0;
    left: 10%;
    transform: translateY(-50%);
    z-index: 5;
  }

  .tab-text {
    display: inline-block;
    position: relative;
    padding: 0.5rem 1.25rem;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-bottom: none;
    border-radius: 4px 4px 0 0;
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--color-ink-muted);
    box-shadow: 0 -2px 4px rgba(0,0,0,0.03);
  }

  .about-container {
    max-width: 900px;
    margin: 0 auto;
    width: 100%;
    position: relative;
  }

  /* Sticky note cluster with CSS Grid for positioning */
  .sticky-cluster {
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    grid-template-rows: auto auto auto;
    gap: 1rem;
    padding: 1rem;
    min-height: 320px;
  }

  /* Individual sticky note */
  .sticky-note {
    position: relative;
    padding: 1rem;
    border-radius: 2px;
    box-shadow: var(--shadow-sticky);
    transform: rotate(var(--rotation, 0deg));
    transition: transform var(--transition-bounce), box-shadow var(--transition-smooth), z-index 0s;
    z-index: 1;
  }

  /* Sticky fold corner effect */
  .sticky-fold {
    position: absolute;
    top: 0;
    right: 0;
    width: 20px;
    height: 20px;
    background: linear-gradient(135deg, transparent 50%, rgba(0,0,0,0.04) 50%);
    pointer-events: none;
  }

  .sticky-note:hover {
    transform: rotate(0deg) translateY(-4px) scale(1.02);
    box-shadow: var(--shadow-lift);
    z-index: 10;
  }

  /* Colors */
  .sticky-yellow { background: var(--color-postit-yellow); }
  .sticky-pink { background: var(--color-postit-pink); }
  .sticky-blue { background: var(--color-postit-blue); }
  .sticky-green { background: var(--color-postit-green); }
  .sticky-orange { background: var(--color-postit-orange); }

  /* Sizes */
  .sticky-large { 
    padding: 1.25rem 1.5rem;
    grid-column: span 6;
    grid-row: span 2;
  }
  .sticky-medium { 
    padding: 1rem 1.25rem;
    grid-column: span 4;
  }
  .sticky-small { 
    padding: 0.75rem 1rem;
    grid-column: span 3;
  }

  /* Grid positions */
  .pos-center { grid-column: 1 / 7; grid-row: 1 / 3; }
  .pos-top-right { grid-column: 7 / 11; grid-row: 1; }
  .pos-right { grid-column: 9 / 12; grid-row: 2; }
  .pos-bottom-left { grid-column: 2 / 5; grid-row: 3; }
  .pos-bottom-right { grid-column: 7 / 10; grid-row: 3; }

  .sticky-title {
    display: block;
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-ink);
    margin-bottom: 0.5rem;
    opacity: 0.7;
  }

  .sticky-emoji {
    display: block;
    font-size: 1.25rem;
    margin-bottom: 0.25rem;
  }

  .sticky-content {
    font-size: 0.85rem;
    line-height: 1.5;
    color: var(--color-ink);
    margin: 0;
  }

  .sticky-large .sticky-content {
    font-size: 0.95rem;
    line-height: 1.6;
  }

  .sticky-small .sticky-content {
    font-size: 0.75rem;
  }

  /* Tags row */
  .tags-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.625rem;
    justify-content: center;
    padding: 1.5rem 1rem;
    margin-top: 0.5rem;
  }

  .tag-scrap {
    display: inline-block;
    padding: 0.375rem 0.75rem;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 1px;
    font-size: 0.7rem;
    font-weight: 500;
    color: var(--color-ink-soft);
    transform: rotate(var(--scrap-rotation, 0deg));
    transition: all var(--transition-smooth);
    box-shadow: 1px 1px 3px rgba(0,0,0,0.04);
  }

  .tag-scrap:hover {
    transform: rotate(0deg) scale(1.05);
    background: var(--color-ink);
    color: var(--color-paper);
    border-color: var(--color-ink);
  }

  /* Paperclip decoration */
  .paperclip-decoration {
    position: absolute;
    top: -10px;
    right: 15%;
    width: 24px;
    height: 60px;
    pointer-events: none;
    z-index: 15;
  }

  .paperclip-svg {
    width: 100%;
    height: 100%;
  }

  /* Responsive adjustments */
  @media (max-width: 768px) {
    .sticky-cluster {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      min-height: auto;
    }

    .sticky-note {
      width: 100%;
      max-width: 320px;
      margin: 0 auto;
    }

    .sticky-large,
    .sticky-medium,
    .sticky-small {
      grid-column: auto;
      grid-row: auto;
    }

    .section-tab {
      left: 5%;
    }

    .paperclip-decoration {
      display: none;
    }
  }

  @media (min-width: 1024px) {
    .about-section {
      padding: 4rem 2rem 5rem;
    }

    .sticky-cluster {
      gap: 1.25rem;
      padding: 1.5rem;
    }
  }
</style>
