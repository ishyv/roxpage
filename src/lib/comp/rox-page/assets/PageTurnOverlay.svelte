<script lang="ts">
  import { onMount } from "svelte";
  import gsap from "gsap";
  import { ATMOSPHERE_CONFIG } from "../atmosphere-constants";

  let overlay: HTMLElement;

  // Section state
  let activeSectionId = "";
  let candidateSectionId: string | null = null;
  let candidateTimer: ReturnType<typeof setTimeout> | null = null;

  // Guardrails against observer jitter + layout shifts causing repeated triggers
  let lastTurnAt = 0;

  const INTERSECTION_MIN = 0.6; // require a "real" intersection
  const STABLE_MS = 160; // must remain candidate for a short time
  const COOLDOWN_MS = 1400; // minimum time between page-turn sweeps

  onMount(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion || !ATMOSPHERE_CONFIG.ENABLE_PAGE_TURN) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Choose the most dominant visible entry as the candidate.
        // IntersectionObserver can fire repeatedly during subtle animations;
        // we debounce + require a high intersectionRatio.
        const best = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => (b.intersectionRatio ?? 0) - (a.intersectionRatio ?? 0))[0];

        if (!best) return;
        if ((best.intersectionRatio ?? 0) < INTERSECTION_MIN) return;

        const newId = (best.target as HTMLElement).id;
        if (!newId) return;

        // If the candidate changed, reset the stability timer.
        if (candidateSectionId !== newId) {
          candidateSectionId = newId;
          if (candidateTimer) clearTimeout(candidateTimer);
          candidateTimer = setTimeout(() => {
            // Still the same candidate after STABLE_MS?
            if (candidateSectionId !== newId) return;

            // Only trigger when we actually switch sections.
            if (activeSectionId && newId !== activeSectionId) {
              const now = Date.now();
              if (now - lastTurnAt > COOLDOWN_MS) {
                lastTurnAt = now;
                triggerPageTurn();
              }
            }

            activeSectionId = newId;
          }, STABLE_MS);
        }
      },
      {
        // The old rootMargin was pretty aggressive and can cause rapid flips
        // between nearby elements during minor layout shifts.
        rootMargin: "-35% 0px -55% 0px",
        threshold: [0, 0.25, 0.5, 0.6, 0.75, 1]
      },
    );

    // Observe ONLY real sections. Observing nested div[id] inside reveal containers
    // is a common source of intersection jitter during animations.
    document.querySelectorAll("section[id]").forEach((el) => {
      observer.observe(el);
    });

    return () => {
      if (candidateTimer) clearTimeout(candidateTimer);
      observer.disconnect();
    };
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
