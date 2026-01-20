<script lang="ts">
  import InkDivider from "../assets/InkDivider.svelte";
  import { reveal } from "$lib/motion/reveal";
  import OrnamentStamp from "../assets/OrnamentStamp.svelte";

  interface Stat {
    label: string;
    value: string;
  }

  interface Props {
    title?: string;
    description?: string;
    stats?: Stat[];
    tags?: string[];
    class?: string;
  }

  let {
    title = "Character Sheet",
    description = "No words can describe this elitist, degenerate, award-winning yapper. Luckily, the streams can.",
    stats = [
      { label: "Streams", value: "~2.1 / year" },
      { label: "Yapping Proheficiency", value: "Legendary" },
      { label: "BL Read", value: "∞" },
      { label: "Favorite Archetype", value: "'Genki'" },
    ],
    tags = [
      "Bookworm",
      "Yumejoshi",
      "F. Enjoyer",
      "Gambler",
      "Steel Pipe ASMR",
    ],
    class: className = "",
  }: Props = $props();
</script>

<section id="about" class="about-section {className} relative overflow-hidden">
  <OrnamentStamp id="about-ornament-tl" position="top-left" motif="divider" scale={1.5} rotation={-5} opacity={0.07} offsetY="2%" offsetX="2%" />
  <OrnamentStamp id="about-ornament-cr" position="center-right" motif="filigree" scale={1.3} rotation={90} opacity={0.05} offsetX="1%" />

  <div class="about-container relative z-10">
    <div use:reveal={{ duration: 1000, y: 0, scale: 0.95 }}>
      <InkDivider variant="ornate" />
    </div>

    <div class="index-card depth-2 paper-surface paper-tilt" use:reveal={{ y: 20, duration: 800 }}>
      <!-- Card header styled like library card -->
      <div class="card-header">
        <div class="catalog-number font-sans" use:reveal={{ delay: 200 }}>CAT. NO. 001</div>
        <h2 class="card-title font-serif" use:reveal={{ delay: 300 }}>{title}</h2>
        <div class="card-line" use:reveal={{ delay: 400, x: -20, duration: 800 }}></div>
      </div>

      <div class="card-body">
        <!-- Main description with margin notes aesthetic -->
        <div class="description-block" use:reveal={{ delay: 500 }}>
          <div class="margin-marker"></div>
          <p class="description-text font-sans">{description}</p>
        </div>

        <!-- Stats as typewriter-style entries -->
        <div class="stats-grid">
          {#each stats as stat, i}
            <div class="stat-item" use:reveal={{ delay: 600 + (i * 100), y: 10, blur: 2 }}>
              <span class="stat-label font-sans">{stat.label}</span>
              <span class="stat-dots"></span>
              <span class="stat-value font-serif">{stat.value}</span>
            </div>
          {/each}
        </div>

        <!-- Tags as stamped chips -->
        <div class="tags-section">
          <span class="tags-label font-sans" use:reveal={{ delay: 800 }}>Subject Tags:</span>
          <div class="tags-list">
            {#each tags as tag, i}
              <span class="tag-chip" use:reveal={{ delay: 900 + (i * 50), scale: 0.9, y: 5 }}>{tag}</span>
            {/each}
          </div>
        </div>
      </div>

      <!-- Decorative stamp -->
      <div class="library-stamp" use:reveal={{ delay: 1500, scale: 1.2, rotate: -25, duration: 400 }}>
        <span>VERIFIED</span>
      </div>
    </div>

    <div use:reveal={{ delay: 1000 }}>
      <InkDivider variant="simple" />
    </div>
  </div>
</section>

<style>
  .about-section {
    padding: 4rem 1rem;
  }

  .about-container {
    max-width: 800px;
    margin: 0 auto;
    width: 100%;
  }

  .index-card {
    position: relative;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    box-shadow: var(--shadow-page);
    padding: 1.5rem;
    margin: 1rem 0;
  }

  @media (max-width: 768px) {
    .index-card {
      background: var(--color-paper-glass);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
    }
  }

  /* Lined paper effect */
  .index-card::before {
    content: "";
    position: absolute;
    left: 1.5rem;
    top: 0;
    bottom: 0;
    width: 1px;
    background: repeating-linear-gradient(
      to bottom,
      transparent,
      transparent 1.5rem,
      var(--color-sky-blue) 1.5rem,
      var(--color-sky-blue) calc(1.5rem + 1px)
    );
    opacity: 0.3;
  }

  .card-header {
    margin-bottom: 1.25rem;
    padding-left: 0.75rem;
  }

  .catalog-number {
    font-size: 0.625rem;
    letter-spacing: 0.2em;
    color: var(--color-warm-gray);
    text-transform: uppercase;
    margin-bottom: 0.5rem;
  }

  .card-title {
    font-size: clamp(1.5rem, 5vw, 1.75rem);
    font-weight: 600;
    color: var(--color-text);
    margin: 0 0 0.5rem 0;
  }

  .card-line {
    height: 2px;
    background: linear-gradient(90deg, var(--color-text) 0%, transparent 100%);
    max-width: 151px;
  }

  .card-body {
    padding-left: 0.75rem;
  }

  .description-block {
    position: relative;
    margin-bottom: 1.5rem;
  }

  .margin-marker {
    position: absolute;
    left: -0.75rem;
    top: 0.25rem;
    width: 6px;
    height: 6px;
    background: var(--color-sky-blue);
    border-radius: 50%;
    opacity: 0.5;
  }

  .description-text {
    font-size: 1rem;
    line-height: 1.7;
    color: var(--color-text);
    margin: 0;
  }

  .stats-grid {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
    padding: 1.25rem;
    background: var(--color-paper-edge);
    border-radius: 2px;
  }

  .stat-item {
    display: flex;
    align-items: baseline;
    gap: 0.4rem;
    flex-wrap: wrap;
  }

  .stat-label {
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--color-text);
    white-space: nowrap;
  }

  .stat-dots {
    flex: 1;
    border-bottom: 1px dotted var(--color-border);
    min-width: 20px;
    opacity: 0.5;
  }

  .stat-value {
    font-size: 0.9375rem;
    font-weight: 600;
    color: var(--color-leather);
  }

  .tags-section {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .tags-label {
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--color-warm-gray);
  }

  .tags-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .tag-chip {
    display: inline-block;
    padding: 0.3rem 0.625rem;
    background: transparent;
    border: 1px solid var(--color-border);
    border-radius: 2px;
    font-family: var(--font-family-sans);
    font-size: 0.7rem;
    font-weight: 500;
    color: var(--color-text);
    transition: all var(--transition-smooth);
  }

  .tag-chip:hover {
    background: var(--color-text);
    border-color: var(--color-text);
    color: var(--color-paper);
  }

  .library-stamp {
    position: absolute;
    bottom: 1rem;
    right: 1rem;
    width: 48px;
    height: 48px;
    border: 2px solid var(--color-leather);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    transform: rotate(-15deg);
    opacity: 0.15;
    pointer-events: none;
  }

  .library-stamp span {
    font-family: var(--font-family-sans);
    font-size: 0.4rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: var(--color-leather);
  }

  @media (min-width: 640px) {
    .index-card {
      padding: 2.5rem 3rem;
    }

    .index-card::before {
      left: 2.5rem;
    }

    .card-header, .card-body {
      padding-left: 1.5rem;
    }

    .margin-marker {
      left: -1.5rem;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
      padding: 1.5rem;
    }
  }
</style>
