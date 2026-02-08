<script lang="ts">
  import { onMount, tick } from "svelte";
  import { fade } from "svelte/transition";
  import gsap from "gsap";
  import Fa from "svelte-fa";
  import {
    faDiscord,
    faTwitch,
    faYoutube,
  } from "@fortawesome/free-brands-svg-icons";
  import { faBookmark, faClock, faHeart } from "@fortawesome/free-solid-svg-icons";
  import { reveal } from "$lib/motion/reveal";
  import { SketchLine, BrushSwipe, PaletteStrip, MarginNote } from "$lib/effects";
  import PlayingCardFrame from "$lib/ui/PlayingCardFrame.svelte";
  import SectionDecor from "$lib/comp/decor/SectionDecor.svelte";
  import HeroLivePreview from "./HeroLivePreview.svelte";
  import { setupTwitchStatusPolling, twitchStatusStore } from "$lib/twitch/liveStatus.svelte";
  import { PUBLIC_TWITCH_CHANNEL } from "$env/static/public";

  const ASSETS_DIR = "\\rox_page_assets\\";
  const IMAGE_EXT = ".webp";
  const PORTRAITS_SRC = [`${ASSETS_DIR}portrait_1${IMAGE_EXT}`, `${ASSETS_DIR}portrait_2${IMAGE_EXT}`, `${ASSETS_DIR}portrait_3${IMAGE_EXT}`];
  let currentPortraits = $state([...PORTRAITS_SRC]);

  function handlePortraitClick() {
    if (twitchStatusStore.status?.isLive) return;
    // Tactile "shuffle" feedback
    gsap.to(".portrait-stack", {
      scale: 0.94,
      rotationX: -5,
      duration: 0.15,
      ease: "power2.out",
      onComplete: () => {
        // Swap mid-animation
        const [first, ...rest] = currentPortraits;
        currentPortraits = [...rest, first];
        
        tick().then(() => {
          gsap.to(".portrait-stack", {
            scale: 1,
            rotationX: 0,
            duration: 0.4,
            ease: "elastic.out(1, 0.75)"
          });
        });
      }
    });
  }

  interface Props {
    name?: string;
    tagline?: string;
    alt_tagline?: string;
    intro?: string;
    class?: string;
  }

  let {
    name = "Rox",
    tagline = "Give me a million dollars.",
    alt_tagline = "This is NOT a cult.",
    intro = "Paper gone astray who streams to terrorize chat, play games badly, and draw bl/anime ✏️",
    class: className = "",
  }: Props = $props();

  // svelte-ignore state_referenced_locally
    let displayedTagline = $state(tagline);
  let animationInterval: any;

  $effect(() => {
    displayedTagline = tagline;
  });

  function animateTagline(to: string) {
    if (animationInterval) clearInterval(animationInterval);
    
    const from = displayedTagline;
    const maxLength = Math.max(from.length, to.length);
    let step = 0;

    animationInterval = setInterval(() => {
      step++;
      let current = "";
      for (let i = 0; i < maxLength; i++) {
        if (i < step) {
          current += to[i] || "";
        } else {
          current += from[i] || "";
        }
      }
      displayedTagline = current;
      if (step >= maxLength) clearInterval(animationInterval);
    }, 40);
  }

  function handleMouseEnter() {
    animateTagline(alt_tagline || tagline);
  }

  function handleMouseLeave() {
    animateTagline(tagline);
  }

  // Stream tag data - each with distinct visual variants
  const stickyNotes = [
    { text: "Mon · Wed · Thu", subtext: "~9PM GMT+8", color: "yellow", rotation: -2, size: "medium", variant: "sticky" },
    { text: "BL / Fujo", subtext: "enthusiast", color: "pink", rotation: 3, size: "small", variant: "washi" },
    { text: "Bad Gamer™", subtext: "certified", color: "blue", rotation: -1, size: "small", variant: "stamp" },
  ];

  const fallbackChannel = PUBLIC_TWITCH_CHANNEL || "roxxannexp";
  const isLive = $derived(twitchStatusStore.status?.isLive === true);
  const twitchChannel = $derived(twitchStatusStore.status?.channel || fallbackChannel);

  onMount(() => {
    const cleanup = setupTwitchStatusPolling();
    return cleanup;
  });
</script>

<section id="hero" class="hero-section {className}">
  <!-- Section decor background layer -->
  <SectionDecor variant="hero" />

  <!-- Binder holes on left edge -->
  <div class="binder-holes-decoration" aria-hidden="true">
    {#each Array(6) as _, i}
      <div class="binder-hole" style="--delay: {i * 50}ms"></div>
    {/each}
  </div>

  <!-- Margin doodle cluster top-right -->
  <div class="margin-doodles" aria-hidden="true" use:reveal={{ delay: 800, duration: 1000, scale: 0.8 }}>
    <svg viewBox="0 0 80 80" class="doodle-svg">
      <circle cx="15" cy="20" r="6" fill="var(--color-accent-coral)" opacity="0.15"/>
      <circle cx="45" cy="12" r="4" fill="var(--color-accent-lavender)" opacity="0.12"/>
      <path d="M60 25 L68 35 L52 35 Z" fill="var(--color-gold-foil)" opacity="0.1"/>
      <path d="M20 50 Q35 40 50 55" stroke="var(--color-accent-lavender)" stroke-width="2" fill="none" opacity="0.08"/>
      <circle cx="65" cy="55" r="5" fill="var(--color-accent-coral)" opacity="0.1"/>
    </svg>
  </div>

  <div class="hero-notebook-spread">
    <!-- LEFT PAGE: Cover Label Card -->
    <div class="cover-page" use:reveal={{ delay: 100, x: -20 }}>
      <div class="cover-card paper-surface depth-2">
        <!-- Tape corners -->
        <div class="tape-corner tape-tl"></div>
        <div class="tape-corner tape-tr"></div>
        
        <!-- Brush stroke behind name -->
        <div class="brush-stroke-bg" aria-hidden="true"></div>
        
        <div class="cover-content">
          <span class="notebook-label font-sans" use:reveal={{ delay: 200 }}>
            <BrushSwipe color="var(--color-accent-coral)" delay={400} />
            ✦ NOTEBOOK NO. 420 ✦
          </span>
          <h1 class="hero-name font-serif" use:reveal={{ delay: 300, y: 15 }}>
            {name}
            <SketchLine mode="underline" delay={500} color="var(--color-ink)" />
          </h1>
          <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
          <p 
            class="hero-tagline font-serif" 
            onmouseenter={handleMouseEnter} 
            onmouseleave={handleMouseLeave}
            use:reveal={{ delay: 400, y: 10 }}
          >
            "{displayedTagline}"
          </p>
          <p class="hero-intro font-sans" use:reveal={{ delay: 500, y: 10 }}>{intro}</p>

          <div class="hero-ctas">
            <a
              href="https://www.twitch.tv/roxxannexp"
              class="hero-cta cta-primary btn-press"
              use:reveal={{ delay: 600, y: 8 }}
            >
              <Fa icon={faTwitch} class="text-white"/>
              <span class="text-white">Watch Stream</span>
            </a>
            <a href="#lore" class="hero-cta cta-secondary btn-press" use:reveal={{ delay: 650, y: 8 }}>
              <Fa icon={faBookmark} />
              <span>Read Lore</span>
            </a>
            <a
              href="https://discord.com/invite/YJgjHhy3b2"
              class="hero-cta cta-tertiary btn-press"
              use:reveal={{ delay: 700, y: 8 }}
            >
              <Fa icon={faDiscord} />
              <span>Discord</span>
            </a>
            <a
              href="https://www.youtube.com/@RoxxanneXP"
              class="hero-cta cta-tertiary btn-press"
              use:reveal={{ delay: 750, y: 8 }}
            >
              <Fa icon={faYoutube} />
              <span>YouTube</span>
            </a>
          </div>
          
          <!-- Palette strip -->
          <div class="palette-row" use:reveal={{ delay: 800 }}>
            <PaletteStrip size="sm" delay={850} />
          </div>
        </div>
        
        <!-- Tape corners bottom -->
        <div class="tape-corner tape-bl"></div>
        <div class="tape-corner tape-br"></div>
        
        <!-- Margin note -->
        <MarginNote text="commission fund: $0 / $1,000,000" position="bottom-right" delay={900} />
      </div>
    </div>

    <!-- RIGHT PAGE: Portrait + Sticky Note Stack -->
    <div class="notes-page" class:is-live={isLive}>
      {#if isLive}
        <HeroLivePreview channel={twitchChannel} status={twitchStatusStore.status} />
      {:else}
        <!-- Portrait with photo corners -->
        <div class="portrait-area" use:reveal={{ delay: 300, x: 20, scale: 0.98 }}>
          <div class="portrait-stack">
            <!-- Back stack layer 2 (deepest) - Queen of Diamonds -->
            <div 
              class="stack-back stack-2" 
              aria-hidden="true"
            >
            
              <PlayingCardFrame rank="Q" suit="diamond" variant="vintage" showCorners={true}>
                {#key currentPortraits[2]}
                  {#if currentPortraits[2]}
                    <img 
                      in:fade={{ duration: 300, delay: 50 }} 
                      src={currentPortraits[2]} 
                      alt="" 
                      class="stack-image" 
                    />
                  {:else}
                    <div class="stack-paper"></div>
                  {/if}
                {/key}
              </PlayingCardFrame>
            </div>

            <!-- Back stack layer 1 - King of Hearts -->
            <div 
              class="stack-back stack-1" 
              aria-hidden="true"
            >
              <PlayingCardFrame rank="K" suit="heart" variant="vintage" showCorners={true}>
                {#key currentPortraits[1]}
                  {#if currentPortraits[1]}
                    <img 
                      in:fade={{ duration: 300, delay: 25 }} 
                      src={currentPortraits[1]} 
                      alt="" 
                      class="stack-image" 
                    />
                  {:else}
                    <div class="stack-paper"></div>
                  {/if}
                {/key}
              </PlayingCardFrame>
            </div>

            <!-- Main Portrait - Ace of Spades -->
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div class="portrait-photo" onclick={handlePortraitClick}>
              <PlayingCardFrame rank="A" suit="spade" variant="casino" showCorners={true} gloss={true}>
                {#key currentPortraits[0]}
                  <img
                    in:fade={{ duration: 400 }}
                    class="portrait-image"
                    src={currentPortraits[0]}
                    alt={`${name} portrait`}
                    loading="eager"
                    decoding="async"
                    fetchpriority="high"
                  />
                {/key}
              </PlayingCardFrame>
              
              <!-- Photo corners (decorative overlay on card) -->
              <div class="photo-corner corner-tl"></div>
              <div class="photo-corner corner-tr"></div>
              <div class="photo-corner corner-bl"></div>
              <div class="photo-corner corner-br"></div>
            </div>
          </div>
        </div>

        <!-- Stream tag cluster -->
        <div class="sticky-cluster">
          {#each stickyNotes as note, i}
            <div 
              class="stream-tag tag-{note.variant} tag-{note.color} tag-{note.size}"
              style="--rotation: {note.rotation}deg"
              use:reveal={{ delay: 500 + (i * 100), y: 15, scale: 0.95 }}
            >
              <span class="tag-text font-sans">{note.text}</span>
              {#if note.subtext}
                <span class="tag-subtext font-sans">{note.subtext}</span>
              {/if}
            </div>
          {/each}
          
          <!-- Tip jar sticky -->
          <div 
            class="sticky-note sticky-orange sticky-small tip-jar-note"
            style="--rotation: 2deg"
            use:reveal={{ delay: 800, y: 15, scale: 0.95 }}
          >
            <a href="https://ko-fi.com/roxxannexp" class="tip-link">
              <Fa icon={faHeart} />
              <span>Ko-fi</span>
            </a>
          </div>
        </div>
      {/if}
    </div>
  </div>
</section>

<style>
  .hero-section {
    min-height: 85svh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 4rem 1.5rem 4rem 3rem;
    overflow: hidden;
    position: relative;
  }

  /* Fallback for older Safari versions that don't support svh */
  @supports not (min-height: 85svh) {
    .hero-section {
      min-height: 85vh;
    }
  }

  /* Notebook ruled background */
  .hero-section::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image:
      repeating-linear-gradient(
        to bottom,
        transparent 0px,
        transparent 27px,
        var(--color-rule-blue-soft) 27px,
        var(--color-rule-blue-soft) 28px
      );
    background-size: 100% 28px;
    opacity: 0.35;
    pointer-events: none;
  }

  /* Margin line */
  .hero-section::after {
    content: '';
    position: absolute;
    left: 48px;
    top: 0;
    bottom: 0;
    width: 1px;
    background: var(--color-margin-red-soft);
    opacity: 0.4;
    pointer-events: none;
  }

  /* Binder holes */
  .binder-holes-decoration {
    position: absolute;
    left: 16px;
    top: 10%;
    bottom: 10%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    z-index: 2;
  }

  .binder-hole {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--color-paper-dark);
    border: 1px solid var(--color-border);
    box-shadow: inset 0 1px 3px rgba(0,0,0,0.1);
  }

  /* Margin doodles */
  .margin-doodles {
    position: absolute;
    top: 8%;
    right: 5%;
    width: 80px;
    height: 80px;
    pointer-events: none;
    z-index: 1;
  }

  .doodle-svg {
    width: 100%;
    height: 100%;
  }

  /* Main spread layout */
  .hero-notebook-spread {
    display: flex;
    flex-direction: column;
    gap: 2rem;
    max-width: 1200px;
    width: 100%;
    position: relative;
    z-index: 1;
  }

  @media (min-width: 1024px) {
    .hero-notebook-spread {
      flex-direction: row;
      gap: 2.5rem;
      align-items: stretch;
    }
  }

  /* LEFT: Cover card */
  .cover-page {
    flex: 1;
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .cover-page {
      flex: 0 1 440px;
      max-width: 440px;
    }
  }

  .cover-card {
    position: relative;
    padding: 2rem 1.5rem;
    background: var(--color-paper);
  }

  .cover-content {
    position: relative;
    z-index: 2;
  }

  /* Tape corners */
  .tape-corner {
    position: absolute;
    width: 48px;
    height: 18px;
    background: linear-gradient(135deg, rgba(255,255,255,0.7) 0%, rgba(248,246,242,0.85) 50%, rgba(255,255,255,0.6) 100%);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
    z-index: 10;
    opacity: 0.9;
    transition: opacity var(--transition-smooth);
  }

  .tape-corner:hover {
    opacity: 1;
  }

  .tape-tl { top: -6px; left: 8%; transform: rotate(-4deg); }
  .tape-tr { top: -6px; right: 8%; transform: rotate(5deg); }
  .tape-bl { bottom: -6px; left: 12%; transform: rotate(3deg); }
  .tape-br { bottom: -6px; right: 10%; transform: rotate(-2deg); }

  /* Brush stroke behind name */
  .brush-stroke-bg {
    position: absolute;
    top: 3.5rem;
    left: -0.5rem;
    width: 180px;
    height: 40px;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 40'%3E%3Cpath d='M10 25 Q50 10 100 22 T190 18' stroke='%23E07B67' stroke-width='18' fill='none' stroke-linecap='round' opacity='0.12'/%3E%3C/svg%3E") no-repeat;
    background-size: contain;
    z-index: 0;
    pointer-events: none;
  }

  .notebook-label {
    display: inline-block;
    position: relative;
    font-size: 0.65rem;
    font-weight: 600;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--color-ink-muted);
    margin-bottom: 0.5rem;
  }

  .hero-name {
    font-size: clamp(2.8rem, 10vw, 4.5rem);
    font-weight: 600;
    color: var(--color-ink);
    line-height: 1;
    margin: 0 0 0.5rem 0;
    position: relative;
  }

  .hero-tagline {
    font-size: clamp(1rem, 3vw, 1.25rem);
    font-weight: 400;
    font-style: italic;
    color: var(--color-ink-soft);
    margin: 0 0 1.25rem 0;
    line-height: 1.4;
  }

  .hero-intro {
    font-size: 0.9rem;
    color: var(--color-ink-soft);
    line-height: 1.7;
    margin: 0 0 1.5rem 0;
    max-width: 420px;
  }

  .hero-ctas {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
  }

  .hero-cta {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    padding: 0.5rem 0.75rem;
    border-radius: 2px;
    font-family: var(--font-family-sans);
    font-size: 0.75rem;
    font-weight: 500;
    text-decoration: none;
    transition: all var(--transition-smooth);
    border: 1px solid transparent;
  }

  .cta-primary {
    background: var(--color-ink);
    color: var(--color-paper);
    border-color: var(--color-ink);
  }

  .cta-primary:hover {
    background: var(--color-ink-soft);
    transform: translateY(-1px);
  }

  .cta-secondary {
    background: var(--color-accent-coral);
    color: white;
    border-color: var(--color-accent-coral);
  }

  .cta-secondary:hover {
    background: var(--color-accent-coral);
    filter: brightness(0.9);
    transform: translateY(-1px);
  }

  .cta-tertiary {
    background: var(--color-paper);
    color: var(--color-ink-soft);
    border: 1px solid var(--color-border);
  }

  .cta-tertiary:hover {
    background: var(--color-paper-dark);
    border-color: var(--color-ink-muted);
  }

  .hero-cta:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  /* Fixed: Constrain icon sizes to prevent them from growing too big */
  .hero-cta :global(svg),
  .tip-link :global(svg) {
    width: 1.5em;
    height: 1.5em;
    flex-shrink: 0;
  }

  /* RIGHT: Notes page */
  .notes-page {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    position: relative;
  }

  .notes-page.is-live {
    gap: 0;
    justify-content: center;
  }

  @media (min-width: 1024px) {
    .notes-page {
      flex: 1 1 auto;
    }
  }

  /* Portrait area */
  .portrait-area {
    position: relative;
    padding: 2rem 1.5rem; /* Space for stack offsets */
    display: flex;
    justify-content: center;
  }

  .portrait-stack {
    position: relative;
    width: 280px;
    height: auto;
    perspective: 1000px;
  }

  .portrait-photo {
    position: relative;
    width: 100%;
    aspect-ratio: 3/4;
    z-index: 10;
    transition: transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
    will-change: transform;
    cursor: pointer;
  }

  .portrait-photo.is-live {
    cursor: default;
  }

  /* Make sure the card frame behaves as the visual container */
  .portrait-photo :global(.playing-card-frame) {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1), var(--shadow-page);
    transition: box-shadow 0.4s ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .portrait-stack:hover .portrait-photo {
      transform: translateY(-8px) rotate(0.5deg);
    }
    
    .portrait-stack:hover .portrait-photo :global(.playing-card-frame) {
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.18), var(--shadow-lift);
    }

    .portrait-stack:hover .portrait-photo.is-live {
      transform: none;
    }

    .portrait-stack:hover .portrait-photo.is-live :global(.playing-card-frame) {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1), var(--shadow-page);
    }
  }

  .stack-back {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    
    /* Configurable variables for resting and hover */
    --x: var(--x-base);
    --y: var(--y-base);
    --r: var(--r-base);
    --o: var(--o-base);
    
    opacity: var(--o);
    transform: translate3d(var(--x), var(--y), 0) rotate(var(--r)) scale(var(--s));
    transition: 
      transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1), 
      opacity 0.4s ease;
    will-change: transform;
    pointer-events: none;
    user-select: none;
    overflow: hidden;
  }

  .stack-1 { 
    z-index: 5;
    --x-base: -18px; --y-base: 12px; --r-base: -6deg; --o-base: 0.45; --s: 1.03;
    --x-hover: -48px; --y-hover: 4px; --r-hover: -12deg; --o-hover: 0.6;
    transition-delay: 0.02s;
  }
  
  .stack-2 { 
    z-index: 1; 
    --x-base: 22px; --y-base: 18px; --r-base: 7deg; --o-base: 0.35; --s: 1.06;
    --x-hover: 52px; --y-hover: 24px; --r-hover: 15deg; --o-hover: 0.5;
    transition-delay: 0.05s;
  }

  @media (hover: hover) and (pointer: fine) {
    .portrait-stack:hover .stack-back {
      --x: var(--x-hover);
      --y: var(--y-hover);
      --r: var(--r-hover);
      --o: var(--o-hover);
    }
  }

  .stack-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: sepia(0.05) contrast(0.95);
  }

  .stack-paper {
    width: 100%;
    height: 100%;
    background: repeating-linear-gradient(
      transparent,
      transparent 12px,
      rgba(0, 0, 0, 0.02) 12px,
      rgba(0, 0, 0, 0.02) 13px
    );
  }

  .portrait-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  /* Photo corners */
  .photo-corner {
    position: absolute;
    width: 20px;
    height: 20px;
    z-index: 5;
  }

  .photo-corner::before,
  .photo-corner::after {
    content: '';
    position: absolute;
    background: var(--color-paper-dark);
    border: 1px solid var(--color-border);
  }

  .photo-corner.corner-tl { top: -4px; left: -4px; }
  .photo-corner.corner-tl::before { width: 16px; height: 6px; top: 0; left: 0; }
  .photo-corner.corner-tl::after { width: 6px; height: 16px; top: 0; left: 0; }

  .photo-corner.corner-tr { top: -4px; right: -4px; }
  .photo-corner.corner-tr::before { width: 16px; height: 6px; top: 0; right: 0; }
  .photo-corner.corner-tr::after { width: 6px; height: 16px; top: 0; right: 0; }

  .photo-corner.corner-bl { bottom: -4px; left: -4px; }
  .photo-corner.corner-bl::before { width: 16px; height: 6px; bottom: 0; left: 0; }
  .photo-corner.corner-bl::after { width: 6px; height: 16px; bottom: 0; left: 0; }

  .photo-corner.corner-br { bottom: -4px; right: -4px; }
  .photo-corner.corner-br::before { width: 16px; height: 6px; bottom: 0; right: 0; }
  .photo-corner.corner-br::after { width: 6px; height: 16px; bottom: 0; right: 0; }

  /* Sticky note cluster */
  .sticky-cluster {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    justify-content: center;
    padding: 0.5rem;
  }
  /* ========== STREAM TAGS (Distinct Variants) ========== */
  .stream-tag {
    position: relative;
    transform: rotate(var(--rotation, 0deg));
    transition: transform var(--transition-bounce), box-shadow var(--transition-smooth);
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .stream-tag:hover {
    transform: rotate(0deg) scale(1.05);
    z-index: 5;
  }

  /* Shared text styles */
  .tag-text {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--color-ink);
  }

  .tag-subtext {
    font-size: 0.65rem;
    color: var(--color-ink-soft);
    opacity: 0.8;
  }

  /* Size variants */
  .tag-small { padding: 0.5rem 0.75rem; }
  .tag-medium { padding: 0.75rem 1rem; }

  /* ═══ VARIANT: Sticky (Classic Post-It) ═══ */
  .tag-sticky {
    padding: 0.75rem 1rem;
    border-radius: 2px;
    box-shadow: var(--shadow-sticky);
    background: var(--color-postit-yellow);
  }

  .tag-sticky::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(90deg, 
      rgba(0,0,0,0.03) 0%, 
      rgba(0,0,0,0.08) 50%, 
      rgba(0,0,0,0.03) 100%
    );
  }

  .tag-sticky:hover {
    box-shadow: var(--shadow-lift);
  }

  /* ═══ VARIANT: Washi (Decorative Tape) ═══ */
  .tag-washi {
    padding: 0.5rem 1.25rem;
    background: linear-gradient(135deg, 
      hsla(330, 70%, 82%, 0.85) 0%, 
      hsla(335, 65%, 78%, 0.9) 100%
    );
    box-shadow: 
      0 1px 4px rgba(0,0,0,0.08),
      inset 0 1px 0 rgba(255,255,255,0.4);
    /* Torn tape edges */
    clip-path: polygon(
      0% 15%, 3% 0%, 8% 12%, 14% 0%, 20% 10%, 26% 0%, 32% 12%, 38% 0%, 44% 10%, 50% 0%, 56% 12%, 62% 0%, 68% 10%, 74% 0%, 80% 12%, 86% 0%, 92% 10%, 97% 0%, 100% 15%,
      100% 85%, 97% 100%, 92% 88%, 86% 100%, 80% 88%, 74% 100%, 68% 88%, 62% 100%, 56% 88%, 50% 100%, 44% 88%, 38% 100%, 32% 88%, 26% 100%, 20% 88%, 14% 100%, 8% 88%, 3% 100%, 0% 85%
    );
  }

  /* Subtle pattern overlay */
  .tag-washi::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image: 
      radial-gradient(circle, rgba(255,255,255,0.3) 1px, transparent 1px);
    background-size: 6px 6px;
    pointer-events: none;
    opacity: 0.6;
  }

  /* Diagonal stripes */
  .tag-washi::after {
    content: '';
    position: absolute;
    inset: 0;
    background-image: linear-gradient(
      45deg, 
      rgba(255,255,255,0.1) 25%, 
      transparent 25%, 
      transparent 50%, 
      rgba(255,255,255,0.1) 50%, 
      rgba(255,255,255,0.1) 75%, 
      transparent 75%, 
      transparent
    );
    background-size: 10px 10px;
    pointer-events: none;
  }

  .tag-washi .tag-text,
  .tag-washi .tag-subtext {
    position: relative;
    z-index: 1;
  }

  .tag-washi .tag-text {
    color: hsl(340, 35%, 25%);
    text-shadow: 0 1px 1px rgba(255,255,255,0.4);
    font-weight: 700;
    letter-spacing: 0.3px;
  }

  .tag-washi .tag-subtext {
    color: hsl(340, 30%, 35%);
  }

  .tag-washi:hover {
    filter: brightness(1.05);
    box-shadow: 
      0 3px 10px rgba(0,0,0,0.12),
      inset 0 1px 0 rgba(255,255,255,0.5);
  }

  /* ═══ VARIANT: Stamp (Official Seal) ═══ */
  .tag-stamp {
    padding: 0.5rem 1rem;
    background: var(--color-paper);
    border: 2px solid hsla(210, 50%, 55%, 0.7);
    border-radius: 3px;
    box-shadow: 
      0 1px 3px rgba(0,0,0,0.08),
      inset 0 0 0 1px rgba(255,255,255,0.5);
  }

  /* Ink letterpress effect */
  .tag-stamp::before {
    content: '✓';
    position: absolute;
    top: 50%;
    left: -2px;
    transform: translateY(-50%) rotate(-12deg);
    font-size: 1.5rem;
    color: hsla(210, 50%, 55%, 0.25);
    font-weight: 900;
    pointer-events: none;
  }

  /* Corner fold */
  .tag-stamp::after {
    content: '';
    position: absolute;
    bottom: 0;
    right: 0;
    width: 10px;
    height: 10px;
    background: linear-gradient(135deg, 
      transparent 50%, 
      hsla(210, 30%, 75%, 0.4) 50%
    );
    pointer-events: none;
  }

  .tag-stamp .tag-text {
    font-variant: small-caps;
    letter-spacing: 0.8px;
    color: hsl(210, 45%, 35%);
    font-weight: 700;
  }

  .tag-stamp .tag-subtext {
    font-style: italic;
    color: hsl(210, 35%, 45%);
    letter-spacing: 0.3px;
  }

  .tag-stamp:hover {
    border-color: hsla(210, 50%, 50%, 0.85);
    box-shadow: 
      0 3px 8px rgba(0,0,0,0.1),
      inset 0 0 0 1px rgba(255,255,255,0.6);
  }

  /* Color overrides for sticky variant */
  .tag-sticky.tag-yellow { background: var(--color-postit-yellow); }
  .tag-sticky.tag-pink { background: var(--color-postit-pink); }
  .tag-sticky.tag-blue { background: var(--color-postit-blue); }
  .tag-sticky.tag-orange { background: var(--color-postit-orange); }
  .tag-sticky.tag-green { background: var(--color-postit-green); }

  /* Keep original sticky-note class for Ko-fi tip jar */
  .sticky-note {
    padding: 0.75rem 1rem;
    border-radius: 2px;
    box-shadow: var(--shadow-sticky);
    transform: rotate(var(--rotation, 0deg));
    transition: transform var(--transition-bounce), box-shadow var(--transition-smooth);
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .sticky-note:hover {
    transform: rotate(0deg) scale(1.03);
    box-shadow: var(--shadow-lift);
    z-index: 5;
  }

  .sticky-yellow { background: var(--color-postit-yellow); }
  .sticky-pink { background: var(--color-postit-pink); }
  .sticky-blue { background: var(--color-postit-blue); }
  .sticky-orange { background: var(--color-postit-orange); }
  .sticky-green { background: var(--color-postit-green); }

  .sticky-small { padding: 0.5rem 0.75rem; }
  .sticky-medium { padding: 0.75rem 1rem; }

  .sticky-text {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--color-ink);
  }

  .sticky-subtext {
    font-size: 0.65rem;
    color: var(--color-ink-soft);
    opacity: 0.8;
  }

  .tip-jar-note {
    cursor: pointer;
  }

  .tip-link {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    text-decoration: none;
    color: var(--color-ink);
    font-size: 0.75rem;
    font-weight: 600;
  }

  /* Responsive */
  @media (max-width: 768px) {
    .hero-section {
      padding: 3rem 1rem 3rem 2.5rem;
    }

    .binder-holes-decoration {
      left: 8px;
    }

    .binder-hole {
      width: 10px;
      height: 10px;
    }

    .hero-section::after {
      left: 32px;
    }

    .margin-doodles {
      width: 60px;
      height: 60px;
      top: 5%;
      right: 3%;
    }

    .cover-card {
      background: var(--color-paper-glass);
      /* backdrop-filter: blur(4px); */
    }

    .portrait-stack {
      width: 200px;
    }

    .stack-back {
      /* Reduce offsets on mobile */
      transform: translate(calc(var(--x) * 0.5), calc(var(--y) * 0.5)) rotate(calc(var(--r) * 0.5)) scale(var(--s));
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
    }

    .sticky-cluster {
      gap: 0.5rem;
    }
  }

  @media (min-width: 1024px) {
    .hero-section {
      padding: 5rem 2rem 5rem 4rem;
    }

    .cover-card {
      padding: 2.5rem 2rem;
    }

    .margin-doodles {
      width: 100px;
      height: 100px;
    }

    .portrait-stack {
      width: 320px;
    }
  }

  @media (prefers-reduced-motion: reduce) {

    .portrait-photo,
    .stack-back,
    .sticky-note {
      transition: none !important;
      animation: none !important;
      transform: none !important;
    }

    .portrait-stack:hover .portrait-photo,
    .portrait-stack:hover .stack-back,
    .sticky-note:hover {
      transform: none !important;
    }
    
    .stack-back {
      /* Keep basic offset but no rotation/extra scale */
      transform: translate3d(calc(var(--x-base) * 0.5), calc(var(--y-base) * 0.5), 0) !important;
      opacity: var(--o-base) !important;
    }
  }
</style>
