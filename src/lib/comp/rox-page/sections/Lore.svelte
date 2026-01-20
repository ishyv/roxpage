<script lang="ts">
  import { onMount } from "svelte";
  import gsap from "gsap";
  import { reveal } from "$lib/motion/reveal";
  import OrnamentStamp from "../assets/OrnamentStamp.svelte";

  interface Chapter {
    number: string;
    title: string;
    content: string;
    theme: {
      color: string;
      bgTint: string;
      flourish: 'seal' | 'ink' | 'stamp' | 'quill';
    };
  }

  interface Props {
    title?: string;
    chapters?: Chapter[];
    class?: string;
  }

  let {
    title = "The Reading Corner",
    chapters = [
      {
        number: "I",
        title: "Prologue",
        content: "Yet to be written...",
        theme: { color: "#D4918C", bgTint: "rgba(212, 145, 140, 0.05)", flourish: 'seal' }
      },
      {
        number: "II",
        title: "Interlude",
        content: "Yet to be written...",
        theme: { color: "#4A5A6A", bgTint: "rgba(74, 90, 106, 0.05)", flourish: 'ink' }
      },
      {
        number: "III",
        title: "Bygones",
        content: "Yet to be written...",
        theme: { color: "#C9A857", bgTint: "rgba(201, 168, 87, 0.05)", flourish: 'stamp' }
      },
      {
        number: "IV",
        title: "Epilogue",
        content: "Yet to be written...",
        theme: { color: "#4A4068", bgTint: "rgba(74, 64, 104, 0.05)", flourish: 'quill' }
      },
    ],
    class: className = "",
  }: Props = $props();

  let openChapter = $state<number | null>(null);
  let chapterEls: HTMLElement[] = [];

  function toggleChapter(index: number) {
    const wasOpen = openChapter === index;
    openChapter = wasOpen ? null : index;

    if (!wasOpen && chapterEls[index]) {
      const content = chapterEls[index].querySelector(".chapter-content");
      if (content) {
        const prefersReducedMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        if (!prefersReducedMotion) {
          gsap.fromTo(
            content,
            { opacity: 0, y: -10 },
            { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" },
          );
        }
      }
    }
  }

  function handleKeydown(e: KeyboardEvent, index: number) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleChapter(index);
    }
  }
</script>

<section id="lore" class="lore-section {className} relative overflow-hidden">
  <OrnamentStamp id="lore-ornament-tl" position="top-left" motif="asterism" scale={1.2} opacity={0.06} offsetY="5%" offsetX="2%" />
  <OrnamentStamp id="lore-ornament-cl" position="center-left" variant="stamp" motif="fleuron" scale={1.4} opacity={0.04} offsetX="0.5%" />

  <div class="lore-container relative z-10">
    <h2 class="lore-title font-serif" use:reveal>{title}</h2>
    <p class="lore-subtitle font-sans" use:reveal={{ delay: 200 }}>Unfold the chapters of her story...</p>

    <div class="chapters-list">
      {#each chapters as chapter, i}
        <article
          class="chapter-item theme-{chapter.theme.flourish} paper-surface depth-1 paper-tilt"
          class:open={openChapter === i}
          class:depth-2={openChapter === i}
          style="--chapter-accent: {chapter.theme.color}; --chapter-bg: {chapter.theme.bgTint}"
          bind:this={chapterEls[i]}
          use:reveal={{ delay: 300 + (i * 100), x: -10 }}
        >
          <!-- SVG Flourishes -->
          <div class="chapter-flourish" aria-hidden="true">
            {#if chapter.theme.flourish === 'seal'}
              <svg viewBox="0 0 100 100" class="flourish-svg seal">
                <circle cx="50" cy="50" r="40" fill="currentColor" opacity="0.1" />
                <path d="M50 20 L80 50 L50 80 L20 50 Z" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="50" cy="50" r="15" fill="none" stroke="currentColor" stroke-width="1" />
              </svg>
            {:else}
            {#if chapter.theme.flourish === 'ink'}
              <svg viewBox="0 0 100 100" class="flourish-svg ink">
                <path d="M20 50 Q40 10 70 40 T90 80" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity="0.08" />
                <circle cx="30" cy="30" r="5" fill="currentColor" opacity="0.1" />
                <circle cx="70" cy="70" r="8" fill="currentColor" opacity="0.05" />
              </svg>
            {:else}
            {#if chapter.theme.flourish === 'stamp'}
              <svg viewBox="0 0 100 100" class="flourish-svg stamp">
                <rect x="25" y="25" width="50" height="50" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="4 2" />
                <path d="M40 40 L60 60 M60 40 L40 60" stroke="currentColor" stroke-width="2" />
              </svg>
            {:else}
            {#if chapter.theme.flourish === 'quill'}
              <svg viewBox="0 0 100 100" class="flourish-svg quill">
                <path d="M80 20 C60 20 40 40 20 80 L25 85 C45 45 65 25 80 20" fill="currentColor" opacity="0.1" />
                <path d="M20 80 L25 85" stroke="currentColor" stroke-width="2" />
              </svg>
            {/if}{/if}{/if}{/if}
          </div>

          <button
            class="chapter-header"
            onclick={() => toggleChapter(i)}
            onkeydown={(e) => handleKeydown(e, i)}
            aria-expanded={openChapter === i}
            aria-controls="chapter-content-{i}"
          >
            <span class="chapter-number font-serif"
              >Chapter {chapter.number}</span
            >
            <span class="chapter-title font-serif">{chapter.title}</span>
            <div class="ink-draw-line"></div>
            <span class="chapter-toggle" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </span>
          </button>

          <div
            id="chapter-content-{i}"
            class="chapter-content"
            role="region"
            aria-labelledby="chapter-header-{i}"
          >
            <div class="content-inner">
              <p class="font-sans">{chapter.content}</p>
            </div>
          </div>
        </article>
      {/each}
    </div>
  </div>
</section>

<style>
  .lore-section {
    padding: 4rem 1rem;
  }

  .lore-container {
    max-width: 700px;
    margin: 0 auto;
    width: 100%;
  }

  .lore-title {
    font-size: clamp(1.75rem, 6vw, 2rem);
    font-weight: 600;
    color: var(--color-text);
    text-align: center;
    margin: 0 0 0.5rem 0;
  }

  .lore-subtitle {
    font-size: 0.875rem;
    color: var(--color-text-muted);
    text-align: center;
    margin: 0 0 2rem 0;
  }

  .chapters-list {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .chapter-item {
    position: relative;
    background: var(--color-paper);
    border: 1px solid var(--color-paper-edge);
    border-radius: 4px;
    overflow: hidden;
    transition: all var(--transition-smooth);
  }

  @media (max-width: 768px) {
    .chapter-item {
      background: var(--color-paper-glass);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
    }
  }

  .chapter-item:hover {
    box-shadow: 0 4px 12px rgba(0,0,0,0.03);
    transform: translateY(-2px);
  }

  .chapter-item.open {
    box-shadow: var(--shadow-page-hover);
    border-color: var(--chapter-accent);
    background: var(--chapter-bg);
  }

  .chapter-flourish {
    position: absolute;
    top: -20px;
    right: -20px;
    width: clamp(60px, 15vw, 100px);
    height: clamp(60px, 15vw, 100px);
    pointer-events: none;
    color: var(--chapter-accent);
    z-index: 0;
    opacity: 0.6;
  }

  .flourish-svg {
    width: 100%;
    height: 100%;
  }

  /* Specific Layout Refinements */
  .theme-seal { border-radius: 8px 2px; }
  .theme-stamp { border-radius: 0; border: 1px dashed var(--color-border); }
  .theme-quill { border-radius: 2px 12px; }

  .chapter-header {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 1.25rem 1rem;
    background: transparent;
    border: none;
    cursor: pointer;
    text-align: left;
    transition: background var(--transition-smooth);
    position: relative;
    z-index: 1;
  }

  .chapter-header:hover {
    background: rgba(0, 0, 0, 0.02);
  }

  .chapter-header:focus-visible {
    outline: 2px solid var(--color-sky-blue);
    outline-offset: -2px;
  }

  .chapter-number {
    font-size: 0.65rem;
    font-weight: 600;
    color: var(--chapter-accent);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    min-width: 64px;
    padding: 2px 6px;
    background: rgba(255, 255, 255, 0.6);
    border-radius: 99px;
    border: 1px solid var(--chapter-accent);
    text-align: center;
    flex-shrink: 0;
  }

  .chapter-title {
    flex: 1;
    font-size: clamp(1rem, 4vw, 1.25rem);
    font-weight: 500;
    color: var(--color-text);
    line-height: 1.2;
  }

  .chapter-item.open .chapter-title {
    color: var(--color-ink-blue);
  }

  .chapter-toggle {
    width: 20px;
    height: 20px;
    color: var(--chapter-accent);
    transition: transform var(--transition-smooth);
    flex-shrink: 0;
  }

  .chapter-toggle svg {
    width: 100%;
    height: 100%;
  }

  .chapter-item.open .chapter-toggle {
    transform: rotate(180deg);
  }

  .chapter-content {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows var(--transition-smooth);
    position: relative;
    z-index: 1;
  }

  .chapter-item.open .chapter-content {
    grid-template-rows: 1fr;
  }

  .content-inner {
    overflow: hidden;
  }

  .content-inner p {
    padding: 0 1rem 1.5rem;
    margin: 0;
    font-size: 1rem;
    line-height: 1.7;
    color: var(--color-text);
    border-top: 1px dashed var(--chapter-accent);
    padding-top: 1.25rem;
    opacity: 0.9;
  }

  /* Page turning visual hint */
  .chapter-item.open::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 3px;
    background: var(--chapter-accent);
  }

  @media (min-width: 640px) {
    .chapter-header {
      padding: 1.5rem;
      gap: 1.5rem;
    }

    .chapter-number {
      font-size: 0.7rem;
      min-width: 80px;
      padding: 2px 8px;
    }

    .content-inner p {
      padding: 0 1.5rem 2rem;
      padding-top: 1.5rem;
    }
  }

  /* Ink Draw Animation */
  .ink-draw-line {
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 1px;
    background: var(--chapter-accent);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 1.2s var(--motion-ease-ink, cubic-bezier(0.4, 0, 0.2, 1));
    z-index: 2;
  }

  .chapter-item:global(.reveal-active) .ink-draw-line {
    transform: scaleX(1);
  }
</style>
