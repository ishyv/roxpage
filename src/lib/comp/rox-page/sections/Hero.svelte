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
  }

  .hero-book-spread {
    display: flex;
    flex-direction: column;
    gap: 2.5rem;
    max-width: 1200px;
    width: 100%;
    position: relative;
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
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--color-text-muted);
    margin-bottom: 0.75rem;
  }

  .hero-name {
    font-size: clamp(2.5rem, 8vw, 4rem);
    font-weight: 600;
    color: var(--color-text);
    line-height: 1.1;
    margin: 0 0 0.75rem 0;
  }

  .hero-tagline {
    font-size: clamp(1.125rem, 3.5vw, 1.5rem);
    font-weight: 400;
    font-style: italic;
    color: var(--color-ink-light);
    margin: 0 0 1.5rem 0;
    line-height: 1.4;
  }

  .hero-intro {
    font-size: 1rem;
    color: var(--color-text);
    line-height: 1.7;
    margin: 0 0 2rem 0;
    opacity: 0.85;
  }

  .hero-ctas {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.75rem;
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
    padding: 0.75rem 1.25rem;
    border-radius: 3px;
    font-family: var(--font-family-sans);
    font-size: 0.875rem;
    font-weight: 500;
    text-decoration: none;
    transition: all var(--transition-smooth);
  }

  .cta-primary {
    background: var(--color-text);
    color: var(--color-paper);
  }

  .cta-primary:hover {
    background: var(--color-ink-blue);
  }

  .cta-secondary {
    background: var(--color-leather);
    color: var(--color-paper);
  }

  .cta-secondary:hover {
    background: #7d5c4a;
  }

  .cta-tertiary {
    background: transparent;
    color: var(--color-ink-blue);
    border: 1px solid var(--color-warm-gray);
  }

  .cta-tertiary:hover {
    background: var(--color-paper-edge);
    border-color: var(--color-ink-blue);
  }

  .hero-cta:focus-visible {
    outline: 2px solid var(--color-sky-blue);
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
    max-width: min(380px, 90vw);
    width: 100%;
    aspect-ratio: 3/4;
  }

  .portrait-matte {
    width: 100%;
    height: 100%;
    background: var(--color-paper-edge);
    border: min(8px, 2vw) solid var(--color-paper);
    box-shadow: var(--shadow-book-spread);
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
    width: clamp(40px, 10vw, 60px);
    height: clamp(15px, 3.5vw, 20px);
    background: rgba(247, 243, 234, 0.8);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  }

  .tape-tl {
    top: -5px;
    left: 10%;
    transform: rotate(-8deg);
  }

  .tape-br {
    bottom: -5px;
    right: 10%;
    transform: rotate(5deg);
  }

  /* Floating Bookmark */
  .floating-bookmark {
    position: absolute;
    top: -1rem;
    right: 5%;
    width: 20px;
    z-index: 10;
    display: block;
  }

  .bookmark-sway {
    animation: sway 6s ease-in-out infinite;
    transform-origin: top center;
  }

  @keyframes sway {
    0%, 100% { transform: rotate(-1deg); }
    50% { transform: rotate(1deg); }
  }

  @keyframes drip {
    0%, 100% { transform: scale(0.8) translateY(0); }
    50% { transform: scale(0.82, 0.95) translateY(20px); }
  }

  /* Ink Blot Effect */
  .ink-blot-container {
    position: absolute;
    top: -20%;
    left: 20%;
    width: 300px;
    height: 300px;
    pointer-events: none;
    z-index: 0;
    opacity: 0.06;
    filter: blur(40px);
  }

  .ink-blot {
    width: 100%;
    height: 100%;
    background: radial-gradient(circle, var(--color-ink-blue) 0%, transparent 70%);
    border-radius: 50%;
    transform: scale(0.8);
    animation: drip 12s ease-in-out infinite;
    transform-origin: top center;
  }

  @media (min-width: 1024px) {
    .floating-bookmark {
      width: 28px;
      right: calc(50% - 14px);
    }
  }

  :global(.bookmark-asset) {
    width: 100%;
    height: auto;
  }
</style>
