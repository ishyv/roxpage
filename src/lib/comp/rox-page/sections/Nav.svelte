<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import { reveal } from "$lib/motion/reveal";
  import { NAV_ITEMS, getNavHref, isCurrentPage } from "$lib/nav/sections";
  import { ATMOSPHERE_CONFIG } from "../atmosphere-constants";

  interface Props {
    class?: string;
  }

  let { class: className = "" }: Props = $props();

  let activeSection = $state("");
  let hoverEnabled = $state(true);
  
  // Reactive current path from $page store
  let currentPath = $derived($page.url.pathname);
  let isIndexPage = $derived(currentPath === "/");

  onMount(() => {
     hoverEnabled = !window.matchMedia("(prefers-reduced-motion: reduce)").matches 
                    && ATMOSPHERE_CONFIG.ENABLE_NAV_SPINE_HOVER;
  });

  function handleClick(e: MouseEvent, item: typeof NAV_ITEMS[0]) {
    e.preventDefault();
    
    if (isIndexPage) {
      // On index page, scroll to anchor
      const target = document.querySelector(item.anchor);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
      }
    } else {
      // On other pages, navigate to the route
      goto(item.route);
    }
  }
  
  function handleLogoClick(e: MouseEvent) {
    e.preventDefault();
    if (isIndexPage) {
      // On index, scroll to top
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      // On other pages, go home with scroll restore
      goto("/", { state: { restoreScroll: true } });
    }
  }

  // Intersection Observer for active section (only on index page)
  $effect(() => {
    if (typeof window === "undefined" || !isIndexPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            activeSection = `#${entry.target.id}`;
          }
        });
      },
      { rootMargin: "-20% 0px -50% 0px", threshold: 0.1 },
    );

    NAV_ITEMS.forEach((item) => {
      const el = document.querySelector(item.anchor);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  });

  let scrollProgress = $state(0);

  onMount(() => {
    const handleScrollProgress = () => {
      const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      scrollProgress = (winScroll / height) * 100;
    };
    window.addEventListener("scroll", handleScrollProgress, { passive: true });
    return () => window.removeEventListener("scroll", handleScrollProgress);
  });
</script>

<nav
  class="book-nav {className}"
  class:hover-fx={hoverEnabled}
  aria-label="Main navigation"
  use:reveal={{ y: -6, duration: 250 }}
>
  <div class="nav-container">
    <!-- Logo/Title -->
    <a
      href={isIndexPage ? "#hero" : "/"}
      class="nav-logo font-serif"
      onclick={handleLogoClick}
      data-sveltekit-preload-code={isIndexPage ? undefined : "hover"}
    >
      <span class="logo-text">Rox</span>
    </a>

    <!-- Book spine tabs -->
    <ul class="nav-items" role="list">
      {#each NAV_ITEMS as item}
        {@const href = isIndexPage ? item.anchor : item.route}
        {@const isActive = isIndexPage 
          ? activeSection === item.anchor 
          : currentPath === item.route}
        <li>
          <a
            {href}
            class="nav-spine"
            class:active={isActive}
            onclick={(e) => handleClick(e, item)}
            data-sveltekit-preload-code={isIndexPage ? undefined : "hover"}
          >
            <span class="spine-label">{item.label}</span>
          </a>
        </li>
      {/each}
    </ul>
  </div>
  <!-- Scroll Progress Line -->
  <div class="scroll-progress-container">
    <div class="scroll-progress-bar" style="width: {scrollProgress}%"></div>
  </div>
</nav>

<style>
  .book-nav {
    position: sticky;
    top: 0;
    z-index: 100;
    background: var(--color-paper-warm);
    border-bottom: 1px solid var(--color-border);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    background: color-mix(in oklab, var(--color-paper-warm) 90%, transparent);
    width: 100%;
    box-shadow: 
      0 1px 0 rgba(255, 255, 255, 0.8) inset,
      var(--shadow-ambient),
      0 4px 20px rgba(93, 64, 55, 0.05);
    transition: transform 0.4s var(--motion-ease-premium);
  }

  .nav-container {
    max-width: 1400px;
    margin: 0 auto;
    padding: 0.5rem 1rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .nav-logo {
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--color-text);
    text-decoration: none;
    transition: transform var(--transition-smooth);
    flex-shrink: 0;
  }

  .nav-logo:hover {
    transform: scale(1.02);
  }

  .nav-items {
    display: flex;
    gap: 0.125rem;
    list-style: none;
    margin: 0;
    padding: 0;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    mask-image: linear-gradient(to right, black 90%, transparent 100%);
  }

  .nav-items::-webkit-scrollbar {
    display: none;
  }

  .nav-spine {
    display: flex;
    align-items: center;
    padding: 0.375rem 0.75rem;
    background: var(--color-paper-edge);
    border-radius: 2px 2px 0 0;
    border: 1px solid transparent;
    border-bottom: none;
    color: var(--color-text);
    text-decoration: none;
    font-family: var(--font-family-sans);
    font-size: 0.75rem;
    font-weight: 500;
    letter-spacing: 0.02em;
    transition:
      background var(--transition-smooth),
      transform var(--transition-smooth),
      box-shadow var(--transition-smooth);
    position: relative;
    white-space: nowrap;
  }

  .nav-spine::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 2px;
    background: var(--color-leather);
    transform: scaleY(0);
    transition: transform var(--transition-smooth), background 0.4s;
    border-radius: 2px 0 0 0;
    transform-origin: bottom;
  }

  .nav-spine.active::before {
    transform: scaleY(1);
    background: var(--color-accent-pink);
    box-shadow: 0 0 8px var(--color-accent-pink);
  }

  .scroll-progress-container {
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 1px;
    background: transparent;
    overflow: hidden;
  }

  .scroll-progress-bar {
    height: 100%;
    background: var(--color-accent-pink);
    transition: width 0.1s linear;
  }

  .nav-spine::after {
    /* Foil Highlight */
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      135deg,
      transparent 0%,
      rgba(255, 255, 255, 0) 40%,
      rgba(255, 255, 255, 0.4) 50%,
      rgba(255, 255, 255, 0) 60%,
      transparent 100%
    );
    opacity: 0;
    transition: opacity 0.4s ease;
    pointer-events: none;
    mix-blend-mode: overlay;
  }

  /* Only apply hover effects if enabled */
  .book-nav.hover-fx .nav-spine:hover {
    background: var(--color-paper);
    transform: translateY(-2px);
    box-shadow: 0 4px 6px rgba(0,0,0,0.05);
    border-color: color-mix(in oklab, var(--color-border) 60%, transparent);
  }

  .book-nav.hover-fx .nav-spine:hover::before {
    transform: scaleY(1);
  }

  .nav-spine.active {
    background: var(--color-paper);
    border-color: var(--color-paper-edge);
    box-shadow: var(--shadow-page);
  }

  .nav-spine:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  @media (min-width: 768px) {
    .nav-container {
      padding: 0.75rem 1.5rem;
      gap: 2rem;
    }

    .nav-logo {
      font-size: 1.5rem;
    }

    .nav-items {
      gap: 0.25rem;
      mask-image: none;
      overflow-x: visible;
    }

    .nav-spine {
      padding: 0.5rem 1rem;
      font-size: 0.875rem;
    }

    .nav-spine::before {
      width: 3px;
    }

    .book-nav.hover-fx .nav-spine:hover {
      transform: translateY(-3px) perspective(500px) rotateX(2deg);
      box-shadow: 
        0 4px 6px rgba(0,0,0,0.05),
        0 10px 15px rgba(0,0,0,0.1);
    }
  }
</style>
