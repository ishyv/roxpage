<script lang="ts">
  import { onMount } from "svelte";
  interface NavItem {
    label: string;
    href: string;
  }

  interface Props {
    items?: NavItem[];
    class?: string;
  }

  import { ATMOSPHERE_CONFIG } from "../atmosphere-constants";

  let {
    items = [
      { label: "About", href: "#about" },
      { label: "Lore", href: "#lore" },
      { label: "Schedule", href: "#schedule" },
      { label: "Gallery", href: "#gallery" },
      { label: "Links", href: "#links" },
    ],
    class: className = "",
  }: Props = $props();

  let activeSection = $state("");
  let hoverEnabled = $state(true);

  onMount(() => {
     hoverEnabled = !window.matchMedia("(prefers-reduced-motion: reduce)").matches 
                    && ATMOSPHERE_CONFIG.ENABLE_NAV_SPINE_HOVER;
  });

  function handleClick(e: MouseEvent, href: string) {
    e.preventDefault();
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  }

  // Intersection Observer for active section
  $effect(() => {
    if (typeof window === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            activeSection = `#${entry.target.id}`;
          }
        });
      },
      { rootMargin: "-30% 0px -70% 0px" },
    );

    items.forEach((item) => {
      const el = document.querySelector(item.href);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  });
</script>

<nav
  class="book-nav {className}"
  class:hover-fx={hoverEnabled}
  role="navigation"
  aria-label="Main navigation"
>
  <div class="nav-container">
    <!-- Logo/Title -->
    <a
      href="#hero"
      class="nav-logo font-serif"
      onclick={(e) => handleClick(e, "#hero")}
    >
      <span class="logo-text">Rox</span>
    </a>

    <!-- Book spine tabs -->
    <ul class="nav-items" role="list">
      {#each items as item}
        <li>
          <a
            href={item.href}
            class="nav-spine"
            class:active={activeSection === item.href}
            onclick={(e) => handleClick(e, item.href)}
          >
            <span class="spine-label">{item.label}</span>
          </a>
        </li>
      {/each}
    </ul>
  </div>
</nav>

<style>
  .book-nav {
    position: sticky;
    top: 0;
    z-index: 100;
    background: var(--color-paper);
    border-bottom: 1px solid var(--color-border);
    backdrop-filter: blur(8px);
    background: rgba(250, 248, 243, 0.95);
  }

  .nav-container {
    max-width: 1400px;
    margin: 0 auto;
    padding: 0.75rem 1.5rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 2rem;
  }

  .nav-logo {
    font-size: 1.5rem;
    font-weight: 600;
    color: var(--color-text);
    text-decoration: none;
    transition: transform var(--transition-smooth);
  }

  .nav-logo:hover {
    transform: scale(1.02);
  }

  .nav-items {
    display: flex;
    gap: 0.25rem;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .nav-spine {
    display: flex;
    align-items: center;
    padding: 0.5rem 1rem;
    background: var(--color-paper-edge);
    border-radius: 2px 2px 0 0;
    border: 1px solid transparent;
    border-bottom: none;
    color: var(--color-text);
    text-decoration: none;
    font-family: var(--font-family-sans);
    font-size: 0.875rem;
    font-weight: 500;
    letter-spacing: 0.02em;
    transition:
      background var(--transition-smooth),
      transform var(--transition-smooth),
      box-shadow var(--transition-smooth);
    position: relative;
  }

  .nav-spine::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 3px;
    background: var(--color-leather);
    opacity: 0;
    transition: opacity var(--transition-smooth);
    border-radius: 2px 0 0 0;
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
    transform: translateY(-3px) perspective(500px) rotateX(2deg);
    box-shadow: 
      0 4px 6px rgba(0,0,0,0.05),
      0 10px 15px rgba(0,0,0,0.1); /* Deeper shadow */
    border-color: rgba(0,0,0,0.05);
  }

  .book-nav.hover-fx .nav-spine:hover::before {
    opacity: 1;
  }

  .book-nav.hover-fx .nav-spine:hover::after {
    opacity: 1;
    transition-duration: 0.6s;
  }

  .nav-spine.active {
    background: var(--color-paper);
    border-color: var(--color-paper-edge);
    box-shadow: var(--shadow-page);
  }

  .nav-spine.active::before {
    opacity: 1;
    background: var(--color-accent-pink);
  }

  .nav-spine:focus-visible {
    outline: 2px solid var(--color-sky-blue);
    outline-offset: 2px;
  }

  /* Mobile responsive */
  @media (max-width: 768px) {
    .nav-container {
      padding: 0.5rem 1rem;
    }

    .nav-items {
      gap: 0.125rem;
    }

    .nav-spine {
      padding: 0.375rem 0.625rem;
      font-size: 0.75rem;
    }

    .nav-logo {
      font-size: 1.25rem;
    }
  }

  @media (max-width: 480px) {
    .nav-items {
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }

    .nav-items::-webkit-scrollbar {
      display: none;
    }
  }
</style>
