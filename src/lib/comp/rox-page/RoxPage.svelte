<script lang="ts">
  import { onMount } from "svelte";
  import gsap from "gsap";

  // Assets
  import PaperGrainOverlay from "./assets/PaperGrainOverlay.svelte";
  import BackgroundAtmosphere from "./assets/BackgroundAtmosphere.svelte";
  import PageTurnOverlay from "./assets/PageTurnOverlay.svelte";
  import IndexTabsRail from "./assets/IndexTabsRail.svelte";
  
  // Effects - deferred loading
  import { PaintDrops, CursorTool } from "$lib/effects";

  // Decor - deferred loading
  import ToolRack from "$lib/decor/ToolRack.svelte";
  import PaperTray from "$lib/decor/PaperTray.svelte";
  import LightSweep from "$lib/decor/LightSweep.svelte";

  // Layout
  import BookSpread from "./BookSpread.svelte";

  // Sections
  import Nav from "./sections/Nav.svelte";
  import UtilityBar from "./UtilityBar.svelte";
  import Hero from "./sections/Hero.svelte";
  import About from "./sections/About.svelte";
  import Lore from "./sections/Lore.svelte";
  import Schedule from "./sections/Schedule.svelte";
  import GalleryPreview from "$lib/features/gallery/GalleryPreview.svelte";
  import Links from "./sections/Links.svelte";
  import Footer from "./sections/Footer.svelte";
  import { uiState } from "./ui-state.svelte";
  import { deferUntilIdle } from "$lib/utils/defer";

  interface ScheduleData {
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
    galleryItems?: any[];
    schedule?: ScheduleData;
    loreCards?: LoreCardData[];
    categories?: CategoryData[];
    class?: string;
  }

  let { galleryItems = [], schedule, loreCards = [], categories = [], class: className = "" }: Props = $props();

  let sectionsContainer: HTMLElement;

  // Deferred decorative components state
  let showBackgroundAtmosphere = $state(false);
  let showPageTurnOverlay = $state(false);
  let showToolRack = $state(false);
  let showPaintDrops = $state(false);
  let showCursorTool = $state(false);

  onMount(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Defer loading of decorative components
    deferUntilIdle(() => {
      showBackgroundAtmosphere = true;
      showPageTurnOverlay = true;
      showToolRack = true;
      showPaintDrops = true;
      showCursorTool = true;
    }, 500);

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
    content="Just your everyday Rox 🗒✂️, find me on Monday, Wednesday, and Thrusday around 9PM GMT+8 (75% accuracy rate)! tldr: bad gamer, bl fujo, weeb art, makes fun of the feet metrics, VODS are on YT cause region lock"
  />
</svelte:head>

  <div class="rox-page {className}">
  {#if showBackgroundAtmosphere}
    <BackgroundAtmosphere />
  {/if}
  <LightSweep intensity="medium" warmth="warm" durationMs={14000} />
  {#if showToolRack}
    <ToolRack />
  {/if}
  <PaperTray bind:isExpanded={uiState.isPaperTrayExpanded} />
  <PaperGrainOverlay opacity={0.25} />
  {#if showPageTurnOverlay}
    <PageTurnOverlay />
  {/if}
  <IndexTabsRail />
  {#if showPaintDrops}
    <PaintDrops />
  {/if}
  {#if showCursorTool}
    <CursorTool />
  {/if}

  <Nav />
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
  .rox-page {
    min-height: 100svh;
    background: var(--color-paper);
    font-family: var(--font-family-sans);
    color: var(--color-text);
    position: relative;
  }

  /* Fallback for older Safari versions that don't support svh */
  @supports not (min-height: 100svh) {
    .rox-page {
      min-height: 100vh;
    }
  }

  @media (max-width: 768px) {
    .rox-page {
      background: transparent;
    }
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
