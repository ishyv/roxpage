<script lang="ts">

  // Sections (Nav removed - using IndexTabsRail in layout)
  import Hero from "./sections/Hero.svelte";
  import About from "./sections/About.svelte";
  import Lore from "./sections/Lore.svelte";
  import Schedule from "./sections/Schedule.svelte";
  import GalleryPreview from "$lib/features/gallery/GalleryPreview.svelte";
  import type { GalleryItem } from "$lib/features/gallery/gallery.model";
  import Links from "./sections/Links.svelte";
  import Footer from "./sections/Footer.svelte";

  interface ScheduleData {
    weekStartISO?: string;
    days: any[];
    approxSpawnText?: string;
    accuracyRate?: number;
    timezone?: string;
  }

  interface LoreCardData {
    key: 'prologue' | 'interlude' | 'bygones' | 'epilogue';
    title: string;
    content: string;
  }

  interface CategoryData {
    key: string;
    name: string;
    color: string;
    order: number;
  }

  interface Props {
    galleryItems?: ReadonlyArray<GalleryItem>;
    schedule?: ScheduleData;
    loreCards?: LoreCardData[];
    categories?: CategoryData[];
    class?: string;
  }

  let { galleryItems = [], schedule, loreCards = [], categories = [], class: className = "" }: Props = $props();

</script>

<div class="rox-page {className}">
  <main>
    <Hero />

    <div class="home-folio">
      <div class="folio-grid">
        <About class="folio-about" />
        <Lore class="folio-lore" {loreCards} />
      </div>

      <div class="folio-section">
        <Schedule
          class="folio-schedule"
          weekStartISO={schedule?.weekStartISO}
          schedule={schedule?.days}
          approxSpawnText={schedule?.approxSpawnText}
          accuracyRate={schedule?.accuracyRate}
          timezone={schedule?.timezone}
          categories={categories}
        />
      </div>

      <div class="folio-section">
        <GalleryPreview items={galleryItems} maxItems={4} />
      </div>

      <div class="folio-section">
        <Links class="folio-links" home />
      </div>
    </div>
  </main>

  <Footer />
</div>

<style>
  /* Main page container */
  .rox-page {
    font-family: var(--font-family-sans);
    color: var(--color-text);
    position: relative;
  }

  main {
    position: relative;
  }

  :global(.gallery-spread) {
    margin-top: 0 !important;
    padding-top: 0 !important;
    background: transparent !important;
    box-shadow: none !important;
  }

  :global(.gallery-spread::before) {
    display: none !important;
  }

  /* Selection color matching theme */
  :global(::selection) {
    background: var(--color-sky-blue);
    color: var(--color-ink-blue);
  }

  .home-folio { background: #f0e8d8; color: #151c30; }
  .folio-grid, .folio-section {
    width: min(100% - clamp(2.5rem, 14vw, 15rem), 76rem);
    margin-inline: auto;
    padding-block: clamp(2.6rem, 7vw, 6.4rem);
  }
  .folio-grid {
    display: grid;
    grid-template-columns: minmax(0, 4fr) minmax(0, 6fr);
    gap: clamp(2.6rem, 5vw, 5.5rem);
    align-items: start;
    border-block-end: 1px solid #564b4947;
  }
  .folio-section + .folio-section { border-block-start: 1px solid #564b4947; }
  .folio-section :global(section) { min-width: 0; }
  @media (max-width: 1024px) { .folio-grid { grid-template-columns: minmax(0, 1fr); } }
</style>
