<script lang="ts">
  import InkDivider from "../assets/InkDivider.svelte";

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
    description = "DESCRIPTION HERE Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    stats = [
      { label: "Streams", value: "~2.1 / year" },
      { label: "Yapping Proheficiency", value: "Legendary" },
      { label: "BL Read", value: "∞" },
      { label: "Favorite Archetype", value: "'Genki'" },
    ],
    tags = [
      "Bookworm",
      "Night Owl",
      "Tea Enthusiast",
      "Lore Master",
      "ASMR Reading",
    ],
    class: className = "",
  }: Props = $props();
</script>

<section id="about" class="about-section {className}">
  <div class="about-container">
    <InkDivider variant="ornate" />

    <div class="index-card">
      <!-- Card header styled like library card -->
      <div class="card-header">
        <div class="catalog-number font-sans">CAT. NO. 001</div>
        <h2 class="card-title font-serif">{title}</h2>
        <div class="card-line"></div>
      </div>

      <div class="card-body">
        <!-- Main description with margin notes aesthetic -->
        <div class="description-block">
          <div class="margin-marker"></div>
          <p class="description-text font-sans">{description}</p>
        </div>

        <!-- Stats as typewriter-style entries -->
        <div class="stats-grid">
          {#each stats as stat}
            <div class="stat-item">
              <span class="stat-label font-sans">{stat.label}</span>
              <span class="stat-dots"></span>
              <span class="stat-value font-serif">{stat.value}</span>
            </div>
          {/each}
        </div>

        <!-- Tags as stamped chips -->
        <div class="tags-section">
          <span class="tags-label font-sans">Subject Tags:</span>
          <div class="tags-list">
            {#each tags as tag}
              <span class="tag-chip">{tag}</span>
            {/each}
          </div>
        </div>
      </div>

      <!-- Decorative stamp -->
      <div class="library-stamp">
        <span>VERIFIED</span>
      </div>
    </div>

    <InkDivider variant="simple" />
  </div>
</section>

<style>
  .about-section {
    padding: 4rem 1.5rem;
  }

  .about-container {
    max-width: 800px;
    margin: 0 auto;
  }

  .index-card {
    position: relative;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    box-shadow: var(--shadow-page);
    padding: 2rem;
    margin: 2rem 0;
  }

  /* Lined paper effect */
  .index-card::before {
    content: "";
    position: absolute;
    left: 2.5rem;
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
    margin-bottom: 1.5rem;
    padding-left: 1.5rem;
  }

  .catalog-number {
    font-size: 0.625rem;
    letter-spacing: 0.2em;
    color: var(--color-warm-gray);
    text-transform: uppercase;
    margin-bottom: 0.5rem;
  }

  .card-title {
    font-size: 1.75rem;
    font-weight: 600;
    color: var(--color-text);
    margin: 0 0 0.75rem 0;
  }

  .card-line {
    height: 2px;
    background: linear-gradient(90deg, var(--color-text) 0%, transparent 100%);
    max-width: 200px;
  }

  .card-body {
    padding-left: 1.5rem;
  }

  .description-block {
    position: relative;
    margin-bottom: 2rem;
  }

  .margin-marker {
    position: absolute;
    left: -1.5rem;
    top: 0.25rem;
    width: 8px;
    height: 8px;
    background: var(--color-sky-blue);
    border-radius: 50%;
    opacity: 0.5;
  }

  .description-text {
    font-size: 1rem;
    line-height: 1.8;
    color: var(--color-text);
    margin: 0;
  }

  .stats-grid {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin-bottom: 2rem;
    padding: 1.5rem;
    background: var(--color-paper-edge);
    border-radius: 2px;
  }

  .stat-item {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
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
    margin: 0 0.25rem;
    opacity: 0.5;
  }

  .stat-value {
    font-size: 1rem;
    font-weight: 600;
    color: var(--color-leather);
    white-space: nowrap;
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
    padding: 0.375rem 0.75rem;
    background: transparent;
    border: 1px solid var(--color-border);
    border-radius: 2px;
    font-family: var(--font-family-sans);
    font-size: 0.75rem;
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
    bottom: 1.5rem;
    right: 1.5rem;
    width: 60px;
    height: 60px;
    border: 2px solid var(--color-leather);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    transform: rotate(-15deg);
    opacity: 0.2;
  }

  .library-stamp span {
    font-family: var(--font-family-sans);
    font-size: 0.5rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: var(--color-leather);
  }

  @media (min-width: 640px) {
    .index-card {
      padding: 2.5rem 3rem;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
    }
  }
</style>
