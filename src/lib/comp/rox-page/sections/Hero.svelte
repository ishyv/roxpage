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

  let heroEl: HTMLElement | undefined = $state();
  let leftPage: HTMLElement | undefined = $state();
  let rightPage: HTMLElement | undefined = $state();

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
    }, 40); // Slightly faster than 24fps for smooth feel
  }

  function handleMouseEnter() {
    animateTagline(alt_tagline || tagline);
  }

  function handleMouseLeave() {
    animateTagline(tagline);
  }

  onMount(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion) return;

    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

    if (leftPage) {
      tl.fromTo(
        leftPage,
        { opacity: 0, x: -30 },
        { opacity: 1, x: 0, duration: 0.8 },
      );
    }
    
    if (rightPage) {
      tl.fromTo(
        rightPage,
        { opacity: 0, x: 30 },
        { opacity: 1, x: 0, duration: 0.8 },
        "-=0.5",
      );
    }

    tl.fromTo(
      ".hero-cta",
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.5, stagger: 0.1 },
      "-=0.3",
    );
  });
</script>

<section id="hero" class="hero-section {className}" bind:this={heroEl}>
  <div class="hero-book-spread">
    <!-- Left Page: Content -->
    <div class="hero-page hero-left" bind:this={leftPage}>
      <div class="page-content">
        <span class="chapter-label font-sans">Chapter I</span>
        <h1 class="hero-name font-serif">{name}</h1>
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <p 
          class="hero-tagline font-serif" 
          onmouseenter={handleMouseEnter} 
          onmouseleave={handleMouseLeave}
        >
          {displayedTagline}
        </p>
        <p class="hero-intro font-sans">{intro}</p>

        <div class="hero-ctas">
          <a
            href="https://www.twitch.tv/roxxannexp"
            class="hero-cta cta-primary btn-press"
          >
            <Fa icon={faTwitch} class="twitch-icon mr-4" />
            <span>Watch Stream</span>
          </a>
          <a href="#lore" class="hero-cta cta-secondary btn-press">
            <Fa icon={faBookmark} class="youtube-icon mr-4" />
            <span>Read Lore</span>
          </a>
          <a
            href="https://discord.com/invite/YJgjHhy3b2"
            class="hero-cta cta-tertiary btn-press"
          >
            <Fa icon={faDiscord} class="discord-icon mr-4" />
            <span>Join Discord</span>
          </a>
          <a
            href="https://www.youtube.com/@RoxxanneXP"
            class="hero-cta cta-tertiary btn-press"
          >
            <Fa icon={faYoutube} class="youtube-icon mr-4" />
            <span>View More</span>
          </a>
        </div>
      </div>
    </div>

    <!-- Floating Bookmark -->
    <div class="floating-bookmark">
      <BookmarkSvg class="bookmark-asset" />
    </div>

    <!-- Right Page: Portrait -->
    <div class="hero-page hero-right" bind:this={rightPage}>
      <div class="portrait-frame">
        <div class="portrait-matte">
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
  }

  .hero-book-spread {
    display: flex;
    flex-direction: column;
    gap: 3rem;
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
  }

  .hero-left {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .page-content {
    max-width: 480px;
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
    font-size: clamp(2.5rem, 6vw, 4rem);
    font-weight: 600;
    color: var(--color-text);
    line-height: 1.1;
    margin: 0 0 0.75rem 0;
  }

  .hero-tagline {
    font-size: clamp(1.125rem, 2.5vw, 1.5rem);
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

  @media (min-width: 768px) {
    .hero-ctas {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  .hero-cta {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0.75rem 1.5rem;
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
  }

  .portrait-frame {
    position: relative;
    max-width: 380px;
    width: 100%;
    aspect-ratio: 3/4;
  }

  .portrait-matte {
    width: 100%;
    height: 100%;
    background: var(--color-paper-edge);
    border: 8px solid var(--color-paper);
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
    width: 60px;
    height: 20px;
    background: rgba(247, 243, 234, 0.8);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  }

  .tape-tl {
    top: -5px;
    left: 20px;
    transform: rotate(-8deg);
  }

  .tape-br {
    bottom: -5px;
    right: 20px;
    transform: rotate(5deg);
  }

  /* Floating Bookmark */
  .floating-bookmark {
    position: absolute;
    top: -1rem;
    right: 10%;
    width: 24px;
    z-index: 10;
    display: none;
  }

  @media (min-width: 1024px) {
    .floating-bookmark {
      display: block;
      width: 28px;
      right: calc(50% - 14px);
    }
  }

  :global(.bookmark-asset) {
    width: 100%;
    height: auto;
  }
</style>
