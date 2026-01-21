<script lang="ts">
  import { onMount } from "svelte";
  import gsap from "gsap";
  import BookmarkSvg from "../assets/BookmarkSvg.svelte";
  import Fa from "svelte-fa";
  import {
    faDiscord,
    faTwitch,
    faYoutube,
  } from "@fortawesome/free-brands-svg-icons";
  import { faBookmark } from "@fortawesome/free-solid-svg-icons";
  import { reveal } from "$lib/motion/reveal";
  import OrnamentStamp from "../assets/OrnamentStamp.svelte";

  const PORTRAIT_SRC = "\\rox_page_assets\\rox_facing_up_nobg.png";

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
    intro = "Paper gone astray who streams to terrorizes chat, to play games badly and to draws bl/anime ✏️",
    class: className = "",
  }: Props = $props();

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
</script>

<section id="hero" class="hero-section {className}">
  <OrnamentStamp id="hero-ornament-tr" position="top-right" motif="fleuron" scale={1.2} opacity={0.08} offsetY="5%" offsetX="5%" />
  <OrnamentStamp id="hero-ornament-bl" position="bottom-left" motif="cornerFiligree" scale={1.1} rotation={180} opacity={0.05} offsetY="10%" offsetX="2%" />

  <div class="hero-book-spread">
    <!-- Faint ink blot effect -->
    <div class="ink-blot-container" use:reveal={{ delay: 100, duration: 1000, y: 0, scale: 0.9 }}>
       <div class="ink-blot"></div>
    </div>

    <!-- Left Page: Content -->
    <div class="hero-page hero-left">
      <div class="page-content">
        <span class="chapter-label font-sans" use:reveal={{ delay: 100 }}>Chapter I</span>
        <h1 class="hero-name font-serif" use:reveal={{ delay: 200, y: 15 }}>{name}</h1>
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <p 
          class="hero-tagline font-serif" 
          onmouseenter={handleMouseEnter} 
          onmouseleave={handleMouseLeave}
          use:reveal={{ delay: 300, y: 15 }}
        >
          {displayedTagline}
        </p>
        <p class="hero-intro font-sans" use:reveal={{ delay: 400, y: 15 }}>{intro}</p>

        <div class="hero-ctas">
          <a
            href="https://www.twitch.tv/roxxannexp"
            class="hero-cta cta-primary btn-press"
            use:reveal={{ delay: 500, y: 10 }}
          >
            <Fa icon={faTwitch} class="twitch-icon mr-4" />
            <span>Watch Stream</span>
          </a>
          <a href="#lore" class="hero-cta cta-secondary btn-press" use:reveal={{ delay: 600, y: 10 }}>
            <Fa icon={faBookmark} class="youtube-icon mr-4" />
            <span>Read Lore</span>
          </a>
          <a
            href="https://discord.com/invite/YJgjHhy3b2"
            class="hero-cta cta-tertiary btn-press"
            use:reveal={{ delay: 700, y: 10 }}
          >
            <Fa icon={faDiscord} class="discord-icon mr-4" />
            <span>Join Discord</span>
          </a>
          <a
            href="https://www.youtube.com/@RoxxanneXP"
            class="hero-cta cta-tertiary btn-press"
            use:reveal={{ delay: 800, y: 10 }}
          >
            <Fa icon={faYoutube} class="youtube-icon mr-4" />
            <span>View More</span>
          </a>
        </div>
      </div>
    </div>

    <!-- Floating Bookmark -->
    <div class="floating-bookmark" use:reveal={{ delay: 1200, y: -20, duration: 800 }}>
      <div class="bookmark-sway">
        <BookmarkSvg class="bookmark-asset" />
      </div>
    </div>

    <!-- Right Page: Portrait -->
    <div class="hero-page hero-right" use:reveal={{ delay: 300, x: 20, scale: 0.98, duration: 800 }}>
      <div class="portrait-frame paper-tilt">
        <div class="portrait-matte depth-3">
          <img
            class="portrait-image"
            src={PORTRAIT_SRC}
            alt={`${name} portrait`}
            loading="eager"
            decoding="async"
            fetchpriority="high"
          />
        </div>
        <!-- Paper tape decorations -->
        <div class="paper-tape tape-tl"></div>
        <div class="paper-tape tape-br"></div>
      </div>
    </div>
  </div>
</section>

<style>
  .hero-section {
    min-height: 80vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 4rem 1.5rem;
    overflow: hidden;
    position: relative;
  }

  /* Notebook ruled background for hero */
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
    opacity: 0.4;
    pointer-events: none;
  }

  /* Margin line */
  .hero-section::after {
    content: '';
    position: absolute;
    left: max(24px, 5%);
    top: 0;
    bottom: 0;
    width: 1px;
    background: var(--color-margin-red-soft);
    opacity: 0.5;
    pointer-events: none;
  }

  .hero-book-spread {
    display: flex;
    flex-direction: column;
    gap: 2.5rem;
    max-width: 1200px;
    width: 100%;
    position: relative;
    z-index: 1;
  }

  @media (min-width: 1024px) {
    .hero-book-spread {
      flex-direction: row;
      gap: 4rem;
    }
  }

  .hero-page {
    flex: 1;
    width: 100%;
  }

  .hero-left {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .page-content {
    max-width: 100%;
  }

  @media (min-width: 1024px) {
    .page-content {
      max-width: 480px;
    }
  }

  .chapter-label {
    display: inline-block;
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--color-accent-coral);
    margin-bottom: 0.75rem;
    padding: 3px 10px;
    background: linear-gradient(to bottom, transparent 40%, rgba(224, 123, 103, 0.15) 40%, rgba(224, 123, 103, 0.15) 85%, transparent 85%);
    border-radius: 2px;
  }

  .hero-name {
    font-size: clamp(2.5rem, 8vw, 4rem);
    font-weight: 600;
    color: var(--color-ink);
    line-height: 1.1;
    margin: 0 0 0.75rem 0;
    position: relative;
    display: inline-block;
  }

  /* Brush underline on name */
  .hero-name::after {
    content: '';
    position: absolute;
    bottom: -2px;
    left: 0;
    width: 60%;
    height: 6px;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 8'%3E%3Cpath d='M0 6 Q20 2 40 5 T80 3 T100 5' stroke='%23E07B67' stroke-width='2.5' fill='none' stroke-linecap='round' opacity='0.5'/%3E%3C/svg%3E") no-repeat;
    background-size: 100% 100%;
  }

  .hero-tagline {
    font-size: clamp(1.125rem, 3.5vw, 1.5rem);
    font-weight: 400;
    font-style: italic;
    color: var(--color-ink-soft);
    margin: 0 0 1.5rem 0;
    line-height: 1.4;
  }

  .hero-intro {
    font-size: 0.95rem;
    color: var(--color-ink-soft);
    line-height: 1.7;
    margin: 0 0 2rem 0;
  }

  .hero-ctas {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.625rem;
  }

  @media (min-width: 640px) {
    .hero-ctas {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  .hero-cta {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0.625rem 1rem;
    border-radius: 3px;
    font-family: var(--font-family-sans);
    font-size: 0.8rem;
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
    box-shadow: var(--shadow-page-hover);
  }

  .cta-secondary {
    background: var(--color-accent-coral);
    color: white;
    border-color: var(--color-accent-coral);
  }

  .cta-secondary:hover {
    background: #d66a55;
    transform: translateY(-1px);
    box-shadow: var(--shadow-page-hover);
  }

  .cta-tertiary {
    background: var(--color-paper);
    color: var(--color-ink-soft);
    border: 1px solid var(--color-border);
  }

  .cta-tertiary:hover {
    background: var(--color-paper-dark);
    border-color: var(--color-ink-muted);
    transform: translateY(-1px);
  }

  .hero-cta:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  /* Portrait side */
  .hero-right {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
  }

  .portrait-frame {
    position: relative;
    max-width: min(360px, 85vw);
    width: 100%;
    aspect-ratio: 3/4;
  }

  .portrait-matte {
    width: 100%;
    height: 100%;
    background: var(--color-paper);
    border: 6px solid var(--color-paper);
    box-shadow: var(--shadow-panel), 0 0 0 1px var(--color-border);
    border-radius: 2px;
    overflow: hidden;
  }

  .portrait-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .paper-tape {
    position: absolute;
    width: clamp(44px, 12vw, 56px);
    height: clamp(16px, 4vw, 20px);
    background: linear-gradient(135deg, rgba(255,255,255,0.7) 0%, rgba(245,243,239,0.85) 50%, rgba(255,255,255,0.6) 100%);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    z-index: 10;
  }

  .tape-tl {
    top: -8px;
    left: 12%;
    transform: rotate(-6deg);
  }

  .tape-br {
    bottom: -8px;
    right: 12%;
    transform: rotate(4deg);
  }

  /* Floating Bookmark - now more like a sticky tab */
  .floating-bookmark {
    position: absolute;
    top: -0.5rem;
    right: 8%;
    width: 18px;
    z-index: 10;
    display: block;
  }

  .bookmark-sway {
    animation: sway 8s ease-in-out infinite;
    transform-origin: top center;
  }

  @media (prefers-reduced-motion: reduce) {
    .bookmark-sway {
      animation: none;
    }
  }

  @keyframes sway {
    0%, 100% { transform: rotate(-0.5deg); }
    50% { transform: rotate(0.5deg); }
  }

  /* Doodle cluster - corner decoration */
  .ink-blot-container {
    position: absolute;
    top: 5%;
    right: 5%;
    width: 80px;
    height: 80px;
    pointer-events: none;
    z-index: 0;
    opacity: 0.06;
  }

  .ink-blot {
    width: 100%;
    height: 100%;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='20' cy='20' r='8' fill='%23E07B67'/%3E%3Ccircle cx='50' cy='30' r='5' fill='%239B8BB8'/%3E%3Cpath d='M70 15 L75 25 L65 25 Z' fill='%23D4A84B'/%3E%3Ccircle cx='80' cy='50' r='6' fill='%23E07B67' opacity='0.7'/%3E%3Cpath d='M30 60 Q40 50 50 60' stroke='%239B8BB8' stroke-width='2' fill='none'/%3E%3C/svg%3E");
    background-size: contain;
    background-repeat: no-repeat;
  }

  @media (min-width: 1024px) {
    .floating-bookmark {
      width: 24px;
      right: calc(50% - 12px);
    }
    
    .ink-blot-container {
      width: 100px;
      height: 100px;
      opacity: 0.05;
    }
  }

  :global(.bookmark-asset) {
    width: 100%;
    height: auto;
  }
</style>
