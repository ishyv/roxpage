<script lang="ts">
  import { reveal } from "$lib/motion/reveal";
  import { FramedCharacterArt } from "./artifacts";
  import SectionDecor from "$lib/comp/decor/SectionDecor.svelte";

  interface Props {
    class?: string;
  }

  let { class: className = "" }: Props = $props();
</script>

<section id="about" class="about-section {className}">
  <!-- Section decor background layer -->
  <SectionDecor variant="about" density="med" />

  <!-- Section label tab -->
  <div class="section-tab" use:reveal={{ delay: 100, y: -10 }}>
    <span class="tab-text font-sans">Character Sheet</span>
  </div>

  <!-- Framed artwork: the character sheet as a gallery piece -->
  <div class="artwork-wrapper">
    <FramedCharacterArt delay={150} />
  </div>
</section>

<style>
  .about-section {
    padding: 3rem 1rem 4rem;
    position: relative;
    overflow: hidden;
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
    box-shadow: 0 -2px 4px var(--shadow-color, rgba(0, 0, 0, 0.03));
  }

  /* Artwork wrapper - centers the framed piece */
  .artwork-wrapper {
    max-width: 900px;
    margin: 0 auto;
    padding: 1.5rem;
  }

  /* Mobile responsive */
  @media (max-width: 768px) {
    .about-section {
      padding: 2.5rem 0.75rem 3rem;
    }

    .artwork-wrapper {
      padding: 1rem;
    }

    .section-tab {
      left: 5%;
    }
  }

  /* Very small screens */
  @media (max-width: 480px) {
    .about-section {
      padding: 2rem 0.5rem 2.5rem;
    }

    .artwork-wrapper {
      padding: 0.75rem;
    }
  }

  /* Large screens */
  @media (min-width: 1024px) {
    .about-section {
      padding: 4rem 2rem 5rem;
    }

    .artwork-wrapper {
      padding: 2rem;
    }
  }
</style>