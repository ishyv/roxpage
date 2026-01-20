<script lang="ts">
  import { onMount } from "svelte";
  import gsap from "gsap";
  import { ATMOSPHERE_CONFIG } from "../atmosphere-constants";

  let container: HTMLElement;
  let activeSectionId = "";

  // Mock data for margin scribbles per section
  // In a real app, this might come from props or a store
  const SECTION_SCRIBBLES: Record<string, string[]> = {
    about: ["bracket-left", "underline-messy"],
    lore: ["star-doodle", "circle-emphasis"],
    schedule: ["arrow-squiggly", "bracket-right"],
    gallery: ["corner-accent", "underline-double"],
    links: ["heart-doodle"],
  };

  onMount(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion || !ATMOSPHERE_CONFIG.ENABLE_MARGIN_NOTES) return;

    // Observe sections to trigger notes
    const updateActiveSection = () => {
      const sections = document.querySelectorAll("section[id], div[id]");
      let current = "";
      sections.forEach((section) => {
        const rect = section.getBoundingClientRect();
        if (rect.top < window.innerHeight / 2 && rect.bottom > 200) {
          current = section.id;
        }
      });

      if (current && current !== activeSectionId) {
        activeSectionId = current;
        animateNotesIn(current);
      }
    };

    window.addEventListener("scroll", updateActiveSection, { passive: true });
    return () => window.removeEventListener("scroll", updateActiveSection);
  });

  function animateNotesIn(sectionId: string) {
    if (!container) return;
    const scribbles = container.querySelectorAll(".margin-scribble");

    // Fade out all
    gsap.to(scribbles, {
      opacity: 0,
      duration: 0.3,
      overwrite: "auto",
    });

    // Fade in relevant ones
    const relevant = container.querySelectorAll(
      `.scribble-for-${sectionId}`,
    );
    if (relevant.length) {
      gsap.fromTo(
        relevant,
        { drawSVG: "0%", opacity: 0 },
        {
          drawSVG: "100%", // Requires DrawSVG plugin, fallback to simple fade if not available
          opacity: ATMOSPHERE_CONFIG.MARGIN_NOTE_OPACITY,
          duration: 1,
          ease: "power2.out",
          stagger: 0.2,
          delay: 0.3,
        },
      );
      // Fallback for no DrawSVG
       gsap.to(relevant, {
          opacity: ATMOSPHERE_CONFIG.MARGIN_NOTE_OPACITY,
          duration: 0.8,
          delay: 0.2
       });
    }
  }
</script>

<div
  class="margin-notes-layer"
  bind:this={container}
  aria-hidden="true"
  style="pointer-events: none;"
>
  <!-- NOTE: Positioning is absolute relative to the book spread container -->

  <!-- About Section Scribbles -->
  <svg
    class="margin-scribble scribble-for-about"
    style="top: 15%; left: 2%; opacity: 0;"
    width="40"
    height="100"
    viewBox="0 0 40 100"
  >
    <path
      d="M30 5 Q5 25 10 50 Q15 75 30 95"
      fill="none"
      stroke="var(--color-ink-blue)"
      stroke-width="2"
      stroke-linecap="round"
    />
  </svg>
    <svg
    class="margin-scribble scribble-for-about"
    style="top: 18%; right: -2%; opacity: 0;"
    width="120"
    height="20"
    viewBox="0 0 120 20"
  >
    <path
      d="M5 10 Q30 5 60 10 T115 8"
      fill="none"
      stroke="var(--color-ink-blue)"
      stroke-width="1.5"
      stroke-linecap="round"
    />
  </svg>

  <!-- Lore Section Scribbles -->
  <svg
    class="margin-scribble scribble-for-lore"
    style="top: 35%; right: 3%; opacity: 0;"
    width="50"
    height="50"
    viewBox="0 0 50 50"
  >
    <path
      d="M25 5 L30 20 L45 25 L30 30 L25 45 L20 30 L5 25 L20 20 Z"
      fill="none"
      stroke="var(--color-accent-pink)"
      stroke-width="1"
    />
  </svg>
    <svg
    class="margin-scribble scribble-for-lore"
    style="top: 38%; left: 4%; opacity: 0;"
    width="40"
    height="40"
    viewBox="0 0 40 40"
  >
      <circle cx="20" cy="20" r="15" fill="none" stroke="var(--color-ink-blue)" stroke-width="2" stroke-dasharray="5,5" />
  </svg>


  <!-- Schedule Scribbles -->
  <svg
      class="margin-scribble scribble-for-schedule"
      style="top: 55%; left: 1%; opacity: 0;"
      width="60"
      height="80"
      viewBox="0 0 60 80"
  >
      <path d="M40 10 Q10 40 40 70" fill="none" stroke="var(--color-leather)" stroke-width="2" />
      <path d="M35 15 L15 40 L35 65" fill="none" stroke="var(--color-leather)" stroke-width="1" opacity="0.5"/>
  </svg>

    <!-- Gallery Scribbles -->
   <svg
      class="margin-scribble scribble-for-gallery"
      style="top: 70%; right: 1%; opacity: 0;"
      width="100"
      height="30"
      viewBox="0 0 100 30"
  >
      <path d="M5 25 Q25 25 35 15 Q45 5 65 5 Q85 5 95 15" fill="none" stroke="var(--color-ink-blue)" stroke-width="1.5" />
      <path d="M5 28 Q30 30 50 28" fill="none" stroke="var(--color-ink-blue)" stroke-width="1" opacity="0.5"/>
  </svg>

  <!-- General bottom notes -->
   <svg
      class="margin-scribble scribble-for-links"
      style="bottom: 5%; right: 5%; opacity: 0;"
      width="40"
      height="40"
      viewBox="0 0 40 40"
  >
      <path d="M20 10 Q35 5 35 20 Q35 35 20 30 Q5 35 5 20 Q5 5 20 10" fill="none" stroke="var(--color-accent-pink)" stroke-width="2" />
  </svg>

</div>

<style>
  .margin-notes-layer {
    position: absolute;
    inset: 0;
    z-index: 10;
    pointer-events: none;
    overflow: hidden;
  }

  .margin-scribble {
    position: absolute;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
