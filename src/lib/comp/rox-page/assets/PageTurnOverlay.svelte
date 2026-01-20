<script lang="ts">
  import { onMount } from "svelte";
  import gsap from "gsap";
  import { ATMOSPHERE_CONFIG } from "../atmosphere-constants";

  let overlay: HTMLElement;
  let activeSectionId = "";

  onMount(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion || !ATMOSPHERE_CONFIG.ENABLE_PAGE_TURN) return;

    // Reuse similar logic to Nav to detect section changes
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const newId = entry.target.id;
            if (activeSectionId && newId !== activeSectionId) {
              triggerPageTurn();
            }
            activeSectionId = newId;
          }
        });
      },
      { rootMargin: "-40% 0px -60% 0px" },
    );

    document.querySelectorAll("section[id], div.reveal-section > div[id]").forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
  });

  function triggerPageTurn() {
    if (!overlay) return;

    // Reset
    gsap.set(overlay, { x: "100%", opacity: 0 });

    const tl = gsap.timeline();

    // Slide in from right (like turning a page from right to left)
    tl.to(overlay, {
      x: "0%",
      opacity: ATMOSPHERE_CONFIG.PAGE_TURN_OPACITY,
      duration: ATMOSPHERE_CONFIG.PAGE_TURN_DURATION * 0.6,
      ease: "power2.in",
    })
    // Slide out to left
    .to(overlay, {
      x: "-100%",
      opacity: 0,
      duration: ATMOSPHERE_CONFIG.PAGE_TURN_DURATION * 0.4,
      ease: "power2.out",
    });
  }
</script>

<div class="page-turn-overlay" bind:this={overlay} aria-hidden="true">
  <div class="page-gradient"></div>
</div>

<style>
  .page-turn-overlay {
    position: fixed;
    inset: 0;
    z-index: 50; /* Below Nav but above content */
    pointer-events: none;
    opacity: 0;
    transform: translateX(100%);
  }

  .page-gradient {
    width: 100%;
    height: 100%;
    background: linear-gradient(
      to left,
      transparent 0%,
      rgba(255, 253, 240, 0.4) 20%,
      rgba(240, 230, 210, 0.8) 50%,
      rgba(20, 15, 10, 0.1) 51%,
      transparent 100%
    );
    /* Shadow for the page edge */
    box-shadow: -10px 0 30px rgba(0,0,0,0.1);
  }
</style>
