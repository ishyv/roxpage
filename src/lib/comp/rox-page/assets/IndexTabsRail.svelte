<script lang="ts">
  import { onMount } from "svelte";
  import { uiState } from "../ui-state.svelte";

  interface NavTab {
    label: string;
    href: string;
    icon: string;
  }

  const tabs: NavTab[] = [
    { label: "Home", href: "#hero", icon: "🏠" },
    { label: "About", href: "#about", icon: "📋" },
    { label: "Lore", href: "#lore", icon: "📖" },
    { label: "Schedule", href: "#schedule", icon: "📅" },
    { label: "Gallery", href: "#gallery", icon: "🖼️" },
    { label: "Links", href: "#links", icon: "🔗" },
  ];

  let activeSection = $state("");
  let isVisible = $state(false);
  let isCollapsed = $state(true);

  onMount(() => {
    // Show rail after initial scroll
    const handleScroll = () => {
      isVisible = window.scrollY > 300;
      uiState.isQuickNavVisible = isVisible;
    };

    // Intersection observer for active section
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            activeSection = `#${entry.target.id}`;
          }
        });
      },
      { rootMargin: "-30% 0px -50% 0px", threshold: 0.1 }
    );

    tabs.forEach((tab) => {
      const el = document.querySelector(tab.href);
      if (el) observer.observe(el);
    });

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll);
    };
  });

  function handleClick(e: MouseEvent, href: string) {
    e.preventDefault();
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  }
</script>

<nav
  class="index-rail"
  class:visible={isVisible}
  class:collapsed={isCollapsed}
  aria-label="Quick navigation"
  onmouseenter={() => isCollapsed = false}
  onmouseleave={() => isCollapsed = true}
>
  <div class="rail-tabs">
    {#each tabs as tab}
      <a
        href={tab.href}
        class="rail-tab"
        class:active={activeSection === tab.href}
        onclick={(e) => handleClick(e, tab.href)}
        aria-current={activeSection === tab.href ? "true" : undefined}
      >
        <span class="tab-icon">{tab.icon}</span>
        <span class="tab-label font-sans">{tab.label}</span>
      </a>
    {/each}
  </div>
</nav>

<style>
  .index-rail {
    position: fixed;
    right: 12px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 90;
    opacity: 0;
    visibility: hidden;
    transition: all var(--transition-smooth);
  }

  .index-rail.visible {
    opacity: 1;
    visibility: visible;
  }

  .rail-tabs {
    display: flex;
    flex-direction: column;
    gap: 4px;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 6px;
    padding: 4px;
    box-shadow: var(--shadow-panel);
    width: 44px;
    transition: width 0.3s var(--transition-smooth);
    overflow: hidden;
  }

  .index-rail:not(.collapsed) .rail-tabs {
    width: 130px;
  }

  .rail-tab {
    display: flex;
    align-items: center;
    width: 36px;
    height: 36px;
    text-decoration: none;
    color: var(--color-ink-muted);
    border-radius: 4px;
    transition: width 0.3s var(--transition-smooth), background 0.2s ease, border-color 0.2s ease;
    position: relative;
    border: 1px solid transparent;
    overflow: hidden;
    flex-shrink: 0;
  }

  .index-rail:not(.collapsed) .rail-tab {
    width: 100%;
  }

  .tab-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    font-size: 1rem;
    flex-shrink: 0;
  }

  .tab-label {
    font-size: 0.75rem;
    font-weight: 500;
    opacity: 0;
    transform: translateX(10px);
    transition: opacity 0.2s ease, transform 0.2s ease;
    white-space: nowrap;
    margin-left: 2px;
  }

  .index-rail:not(.collapsed) .tab-label {
    opacity: 1;
    transform: translateX(0);
  }

  .rail-tab:hover {
    background: var(--color-paper-edge);
    color: var(--color-ink);
    border-color: var(--color-border);
  }

  .rail-tab.active {
    background: var(--color-paper-dark);
    color: var(--color-ink);
    border-color: transparent; /* Explicitly remove border to avoid confusion */
  }

  .rail-tab.active::before {
    content: '';
    position: absolute;
    left: 0;
    top: 25%;
    bottom: 25%;
    width: 3px;
    background: var(--color-accent-coral);
    border-radius: 0 2px 2px 0;
  }

  .rail-tab:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: -2px;
  }

  /* Hide on mobile */
  @media (max-width: 1024px) {
    .index-rail {
      display: none;
    }
  }

  /* Respect reduced motion */
  @media (prefers-reduced-motion: reduce) {
    .index-rail,
    .rail-tabs,
    .rail-tab,
    .tab-label {
      transition: none;
    }
  }
</style>
