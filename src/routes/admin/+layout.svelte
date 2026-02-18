<script lang="ts">
  import { page } from '$app/state';
  let { children } = $props();

  let navOpen = $state(false);

  function closeNav() {
    navOpen = false;
  }
</script>

<div class="admin-layout">
  <nav class="admin-nav">
    <div class="nav-bar">
      <a href="/admin/schedule" class="nav-brand font-serif">
        <span class="brand-icon">📓</span>
        <span>Rox Admin</span>
      </a>
      <button
        class="nav-toggle"
        onclick={() => navOpen = !navOpen}
        aria-label={navOpen ? 'Close navigation' : 'Open navigation'}
        aria-expanded={navOpen}
      >
        <span class="toggle-bar" class:open={navOpen}></span>
      </button>
    </div>
    <div class="nav-links font-sans" class:nav-open={navOpen}>
      <a href="/admin/schedule" class="nav-link" class:active={page.url.pathname === '/admin/schedule'} onclick={closeNav}>Schedule</a>
      <a href="/admin/lore" class="nav-link" class:active={page.url.pathname === '/admin/lore'} onclick={closeNav}>Lore</a>
      <a href="/admin/gallery" class="nav-link" class:active={page.url.pathname === '/admin/gallery'} onclick={closeNav}>Gallery</a>
      <a href="/admin/theme" class="nav-link" class:active={page.url.pathname === '/admin/theme'} onclick={closeNav}>Theme</a>
      <a href="/admin/atmosphere" class="nav-link" class:active={page.url.pathname === '/admin/atmosphere'} onclick={closeNav}>Atmosphere</a>
      <a href="/admin/announcements" class="nav-link" class:active={page.url.pathname === '/admin/announcements'} onclick={closeNav}>Announcements</a>
      <a href="/" target="_blank" class="nav-link nav-link-external" onclick={closeNav}>View Site →</a>
    </div>
  </nav>
  <main class="admin-main">
    {@render children?.()}
  </main>
</div>

<style>
  .admin-layout {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    background: var(--color-paper-warm);
  }

  .admin-nav {
    background: var(--color-paper);
    border-bottom: 1px solid var(--color-border);
    padding: 0.625rem 1rem;
    position: sticky;
    top: 0;
    z-index: 100;
    box-shadow: var(--shadow-page);
    overflow: hidden;
  }

  .nav-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .nav-brand {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    text-decoration: none;
    color: var(--color-ink);
    flex-shrink: 0;
  }

  .brand-icon {
    font-size: 1.125rem;
  }

  /* Hamburger toggle — hidden on desktop */
  .nav-toggle {
    display: none;
    padding: 0.5rem;
    background: transparent;
    border: 1px solid var(--color-border);
    border-radius: 3px;
    cursor: pointer;
    width: 36px;
    height: 36px;
    align-items: center;
    justify-content: center;
    transition: background var(--transition-smooth);
  }

  .nav-toggle:hover {
    background: var(--color-paper-edge);
  }

  .toggle-bar,
  .toggle-bar::before,
  .toggle-bar::after {
    display: block;
    width: 18px;
    height: 2px;
    background: var(--color-ink);
    border-radius: 1px;
    transition: transform 0.2s ease, opacity 0.2s ease;
    position: relative;
  }

  .toggle-bar::before,
  .toggle-bar::after {
    content: '';
    position: absolute;
    left: 0;
    width: 100%;
  }

  .toggle-bar::before {
    top: -5px;
  }

  .toggle-bar::after {
    top: 5px;
  }

  .toggle-bar.open {
    background: transparent;
  }

  .toggle-bar.open::before {
    top: 0;
    transform: rotate(45deg);
  }

  .toggle-bar.open::after {
    top: 0;
    transform: rotate(-45deg);
  }

  .nav-links {
    display: flex;
    gap: 0.25rem;
    flex-wrap: wrap;
  }

  .nav-link {
    padding: 0.4rem 0.625rem;
    font-size: 0.7rem;
    font-weight: 500;
    color: var(--color-ink-muted);
    text-decoration: none;
    border-radius: 3px;
    transition: all var(--transition-smooth);
    border: 1px solid transparent;
    white-space: nowrap;
  }

  .nav-link:hover {
    color: var(--color-ink);
    background: var(--color-paper-edge);
  }

  .nav-link.active {
    color: var(--color-ink);
    background: var(--color-paper);
    border-color: var(--color-border);
    box-shadow: var(--shadow-page);
  }

  .nav-link:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .admin-main {
    flex: 1;
    background: var(--color-paper-warm);
    padding: 1.5rem 1rem;
    position: relative;
    overflow-x: hidden;
  }

  /* Subtle ruled lines in admin background */
  .admin-main::before {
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
    opacity: 0.15;
    pointer-events: none;
  }

  /* Mobile: collapsible nav */
  @media (max-width: 767px) {
    .nav-toggle {
      display: flex;
    }

    .nav-links {
      display: none;
      flex-direction: column;
      gap: 0.125rem;
      padding-top: 0.625rem;
      margin-top: 0.625rem;
      border-top: 1px solid var(--color-border);
    }

    .nav-links.nav-open {
      display: flex;
    }

    .nav-link {
      padding: 0.625rem 0.75rem;
      font-size: 0.8rem;
      border-radius: 4px;
    }

    .nav-link.active {
      background: var(--color-paper-edge);
    }
  }

  @media (min-width: 768px) {
    .admin-nav {
      padding: 0.75rem 1.5rem;
    }

    .nav-bar {
      display: contents;
    }

    .nav-link {
      padding: 0.5rem 0.875rem;
      font-size: 0.75rem;
    }

    .admin-main {
      padding: 2rem 1.5rem;
    }
  }
</style>
