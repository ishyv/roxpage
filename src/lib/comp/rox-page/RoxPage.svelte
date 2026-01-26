<script lang="ts">
  import { onMount } from "svelte";
  import gsap from "gsap";

  // Layout
  import BookSpread from "./BookSpread.svelte";

  // Sections (Nav removed - using IndexTabsRail in layout)
  import UtilityBar from "./UtilityBar.svelte";
  import Hero from "./sections/Hero.svelte";
  import About from "./sections/About.svelte";
  import Lore from "./sections/Lore.svelte";
  import Schedule from "./sections/Schedule.svelte";
  import GalleryPreview from "$lib/features/gallery/GalleryPreview.svelte";
  import type { GalleryItem } from "$lib/features/gallery/gallery.model";
  import Links from "./sections/Links.svelte";
  import Footer from "./sections/Footer.svelte";
  import { uiState } from "./ui-state.svelte";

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

  let sectionsContainer: HTMLElement;

  onMount(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) return;

    // Scroll reveal animations
    const sections = sectionsContainer.querySelectorAll(".reveal-section");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            gsap.fromTo(
              entry.target,
              { opacity: 0, y: 30 },
              { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" },
            );
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -50px 0px" },
    );

    sections.forEach((section) => {
      gsap.set(section, { opacity: 0, y: 30 });
      observer.observe(section);
    });

    return () => observer.disconnect();
  });
</script>

<svelte:head>
  <title>Rox | VTuber</title>
  <meta
    name="description"
    content="Just your everyday Rox 🗒✂️, find me on Monday, Wednesday, and Thrusday around 9PM GMT+8 (69% accuracy rate)! tldr: bad gamer, bl fujo, weeb art, makes fun of the feet metrics, VODS are on YT cause region lock"
  />
</svelte:head>

<div class="rox-page {className}">
  <UtilityBar 
    isPaperTrayExpanded={uiState.isPaperTrayExpanded} 
    onTogglePaperTray={() => uiState.isPaperTrayExpanded = !uiState.isPaperTrayExpanded} 
  />

  <main bind:this={sectionsContainer}>
    <BookSpread>
      <Hero />

      <div class="reveal-section">
        <About />
      </div>

      <div class="reveal-section">
        <Lore loreCards={loreCards} />
      </div>
    </BookSpread>

    <div class="reveal-section">
      <Schedule 
        weekStartISO={schedule?.weekStartISO}
        schedule={schedule?.days}
        approxSpawnText={schedule?.approxSpawnText}
        accuracyRate={schedule?.accuracyRate}
        timezone={schedule?.timezone}
        categories={categories}
      />
    </div>

    <div class="reveal-section">
      <GalleryPreview items={galleryItems.length ? galleryItems : []} maxItems={4} />
    </div>

    <div class="reveal-section">
      <Links />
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
</style>
