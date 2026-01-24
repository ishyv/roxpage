<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import { browser } from "$app/environment";
  import { uiState } from "../ui-state.svelte";
  import { 
    NAV_SECTIONS, 
    type NavSection,
    scrollSpyState, 
    initScrollSpy, 
    destroyScrollSpy 
  } from "$lib/nav";

  // Reactive state
  let isVisible = $state(false);
  let isExpanded = $state(false);
  let isMobile = $state(false);
  let railElement: HTMLElement;
  
  // Reactive current path
  let currentPath = $derived($page.url.pathname);
  let isIndexPage = $derived(currentPath === "/");

  // Visibility threshold (show after scrolling past hero)
  const SCROLL_THRESHOLD = 200;

  onMount(() => {
    // Detect mobile
    const updateMobile = () => {
      isMobile = window.matchMedia("(max-width: 768px)").matches;
    };
    updateMobile();
    
    const mediaQuery = window.matchMedia("(max-width: 768px)");
    mediaQuery.addEventListener("change", updateMobile);

    // Scroll visibility
    const handleScroll = () => {
      isVisible = window.scrollY > SCROLL_THRESHOLD;
      uiState.isQuickNavVisible = isVisible;
    };

    // Initialize scroll-spy if on index page
    if (isIndexPage) {
      initScrollSpy();
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    // Click outside to close on mobile
    const handleClickOutside = (e: MouseOrTouchEvent) => {
      if (!railElement) return;
      if (isMobile && isExpanded && !railElement.contains(e.target as Node)) {
        isExpanded = false;
      }
    };

    document.addEventListener("click", handleClickOutside);
    document.addEventListener("touchend", handleClickOutside);

    return () => {
      mediaQuery.removeEventListener("change", updateMobile);
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("click", handleClickOutside);
      document.removeEventListener("touchend", handleClickOutside);
      destroyScrollSpy();
    };
  });

  // Re-init scroll spy when route changes
  $effect(() => {
    if (!browser) return;
    
    if (isIndexPage) {
      // Small delay to ensure DOM is ready
      setTimeout(() => initScrollSpy(), 100);
    } else {
      destroyScrollSpy();
    }
  });

  type MouseOrTouchEvent = MouseEvent | TouchEvent;

  function handleNavClick(e: MouseEvent, section: NavSection) {
    e.preventDefault();
    e.stopPropagation();

    if (isIndexPage) {
      // On index page, smooth scroll to anchor
      const target = document.querySelector(section.anchor);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        // Collapse after navigation on mobile
        if (isMobile) {
          isExpanded = false;
        }
      }
    } else {
      // On other pages, navigate to index with hash
      if (section.route === null || section.id === 'hero') {
        // Hero/Home - go to index root
        goto(`/${section.anchor}`);
      } else {
        // For other sections, navigate to index with anchor
        goto(`/${section.anchor}`);
      }
      if (isMobile) {
        isExpanded = false;
      }
    }
  }

  function handleRailClick(e: MouseEvent) {
    // Only toggle on mobile when clicking the rail container (not a nav item)
    if (isMobile) {
      e.stopPropagation();
      isExpanded = !isExpanded;
    }
  }

  function handleMouseEnter() {
    if (!isMobile) {
      isExpanded = true;
    }
  }

  function handleMouseLeave() {
    if (!isMobile) {
      isExpanded = false;
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape" && isExpanded) {
      isExpanded = false;
    }
    if (e.key === "Enter" || e.key === " ") {
      isExpanded = !isExpanded;
    }
  }

  // Get active state for a section
  function isActive(section: NavSection): boolean {
    if (isIndexPage) {
      return scrollSpyState.activeSection === section.anchor;
    } else {
      // On dedicated pages, check if we're on that route
      return section.route !== null && currentPath === section.route;
    }
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div 
  class="nav-rail-wrapper"
  class:visible={isVisible}
  class:expanded={isExpanded}
  class:mobile={isMobile}
  bind:this={railElement}
  onmouseenter={handleMouseEnter}
  onmouseleave={handleMouseLeave}
  onkeydown={handleKeyDown}
  role="group"
  aria-label="Navigation controls"
>
<nav
  class="nav-rail"
  aria-label="Page navigation"
>
  <!-- Mobile expand affordance -->
  {#if isMobile}
    <button
      class="rail-toggle"
      onclick={handleRailClick}
      aria-expanded={isExpanded}
      aria-label={isExpanded ? "Collapse navigation" : "Expand navigation"}
    >
      <span class="toggle-icon" class:rotated={isExpanded}>
        ◀
      </span>
    </button>
  {/if}

  <div class="rail-tabs">
    {#each NAV_SECTIONS as section (section.id)}
      {@const active = isActive(section)}
      <a
        href={isIndexPage ? section.anchor : `/${section.anchor}`}
        class="rail-tab"
        class:active
        onclick={(e) => handleNavClick(e, section)}
        aria-current={active ? "page" : undefined}
        tabindex={isVisible ? 0 : -1}
      >
        <span class="tab-icon">{section.icon}</span>
        <span class="tab-label font-sans">{section.label}</span>
        {#if active}
          <span class="active-indicator" aria-hidden="true"></span>
        {/if}
      </a>
    {/each}
  </div>
</nav>
</div>

<style>
  /* Wrapper handles positioning and visibility */
  .nav-rail-wrapper {
    position: fixed;
    right: 12px;
    top: 50%;
    transform: translateY(-50%) translateX(10px);
    z-index: 90;
    opacity: 0;
    visibility: hidden;
    transition: 
      opacity 0.3s ease,
      visibility 0.3s ease,
      transform 0.3s ease;
  }

  .nav-rail-wrapper.visible {
    opacity: 1;
    visibility: visible;
    transform: translateY(-50%) translateX(0);
  }

  /* Mobile positioning - respect safe area */
  .nav-rail-wrapper.mobile {
    right: max(8px, env(safe-area-inset-right, 8px));
    bottom: max(80px, calc(env(safe-area-inset-bottom, 20px) + 60px));
    top: auto;
    transform: translateX(0);
  }

  .nav-rail-wrapper.mobile.visible {
    transform: translateX(0);
  }

  /* Nav element is just a wrapper */
  .nav-rail {
    display: contents;
  }

  .rail-tabs {
    display: flex;
    flex-direction: column;
    gap: 4px;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 8px;
    padding: 6px;
    box-shadow: 
      var(--shadow-panel, 0 4px 12px rgba(0, 0, 0, 0.1)),
      0 0 0 1px rgba(255, 255, 255, 0.5) inset;
    width: 48px;
    transition: width 0.25s var(--motion-ease-premium, cubic-bezier(0.4, 0, 0.2, 1));
    overflow: hidden;
  }

  /* Expanded state */
  .nav-rail-wrapper.expanded .rail-tabs {
    width: 140px;
  }

  /* Desktop hover zone extension */
  .nav-rail-wrapper:not(.mobile)::before {
    content: '';
    position: absolute;
    right: 0;
    top: -20px;
    bottom: -20px;
    left: -20px;
    pointer-events: auto;
  }

  /* Mobile toggle button */
  .rail-toggle {
    position: absolute;
    left: -32px;
    top: 50%;
    transform: translateY(-50%);
    width: 28px;
    height: 48px;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-right: none;
    border-radius: 6px 0 0 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: -2px 0 8px rgba(0, 0, 0, 0.08);
    transition: background 0.2s ease;
  }

  .rail-toggle:hover {
    background: var(--color-paper-edge);
  }

  .toggle-icon {
    font-size: 0.75rem;
    color: var(--color-ink-muted);
    transition: transform 0.25s ease;
    display: inline-block;
  }

  .toggle-icon.rotated {
    transform: rotate(180deg);
  }

  /* Individual tab */
  .rail-tab {
    display: flex;
    align-items: center;
    width: 36px;
    min-height: 44px; /* Touch-friendly minimum */
    text-decoration: none;
    color: var(--color-ink-muted);
    border-radius: 6px;
    transition: 
      width 0.25s var(--motion-ease-premium, cubic-bezier(0.4, 0, 0.2, 1)),
      background 0.2s ease,
      color 0.2s ease;
    position: relative;
    overflow: hidden;
    flex-shrink: 0;
    padding: 0 6px;
  }

  .nav-rail-wrapper.expanded .rail-tab {
    width: 100%;
  }

  .tab-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    font-size: 1rem;
    flex-shrink: 0;
    position: relative;
  }

  .tab-label {
    font-size: 0.75rem;
    font-weight: 500;
    opacity: 0;
    transform: translateX(8px);
    transition: 
      opacity 0.2s ease 0.05s,
      transform 0.2s ease 0.05s;
    white-space: nowrap;
    margin-left: 8px;
    pointer-events: none;
  }

  .nav-rail-wrapper.expanded .tab-label {
    opacity: 1;
    transform: translateX(0);
    pointer-events: auto;
  }

  /* Hover & focus states */
  .rail-tab:hover {
    background: var(--color-paper-edge);
    color: var(--color-ink);
  }

  .rail-tab:focus-visible {
    outline: 2px solid var(--color-focus, var(--color-sky-blue));
    outline-offset: -2px;
  }

  /* Active state */
  .rail-tab.active {
    background: var(--color-paper-dark, rgba(0, 0, 0, 0.05));
    color: var(--color-ink);
  }

  .active-indicator {
    position: absolute;
    left: 0;
    top: 25%;
    bottom: 25%;
    width: 3px;
    background: var(--color-accent-coral, #e68a7c);
    border-radius: 0 2px 2px 0;
    box-shadow: 0 0 6px var(--color-accent-coral, #e68a7c);
  }

  /* Collapsed active dot indicator */
  .nav-rail-wrapper:not(.expanded) .rail-tab.active .tab-icon::after {
    content: '';
    position: absolute;
    right: -2px;
    top: -2px;
    width: 6px;
    height: 6px;
    background: var(--color-accent-coral, #e68a7c);
    border-radius: 50%;
    box-shadow: 0 0 4px var(--color-accent-coral, #e68a7c);
  }

  /* Mobile-specific styles */
  .nav-rail-wrapper.mobile .rail-tabs {
    border-radius: 12px;
    padding: 8px;
  }

  .nav-rail-wrapper.mobile .rail-tab {
    min-height: 48px; /* Larger touch targets on mobile */
  }

  .nav-rail-wrapper.mobile.expanded .rail-tabs {
    width: 160px;
  }

  /* Reduced motion */
  @media (prefers-reduced-motion: reduce) {
    .nav-rail-wrapper,
    .rail-tabs,
    .rail-tab,
    .tab-label,
    .toggle-icon {
      transition: none;
    }
  }
</style>
