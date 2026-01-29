<script lang="ts">
  import { page } from '$app/state';
  let { children } = $props();
</script>

<div class="admin-layout">
  <nav class="admin-nav">
    <a href="/admin/schedule" class="nav-brand font-serif">
      <span class="brand-icon">📓</span>
      <span>Rox Admin</span>
    </a>
    <div class="nav-links font-sans">
      <a href="/admin/schedule" class="nav-link" class:active={page.url.pathname === '/admin/schedule'}>Schedule</a>
      <a href="/admin/lore" class="nav-link" class:active={page.url.pathname === '/admin/lore'}>Lore</a>
      <a href="/admin/gallery" class="nav-link" class:active={page.url.pathname === '/admin/gallery'}>Gallery</a>
      <a href="/admin/theme" class="nav-link" class:active={page.url.pathname === '/admin/theme'}>Theme</a>
      <a href="/admin/atmosphere" class="nav-link" class:active={page.url.pathname === '/admin/atmosphere'}>Atmosphere</a>
      <a href="/" target="_blank" class="nav-link nav-link-external">View Site →</a>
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
  }

  .nav-container {
    max-width: 1200px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .nav-brand {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    text-decoration: none;
    color: var(--color-ink);
  }

  .brand-icon {
    font-size: 1.125rem;
  }

  .brand-text {
    font-size: 0.8rem;
    font-weight: 600;
    letter-spacing: 0.04em;
  }

  .nav-links {
    display: flex;
    gap: 0.25rem;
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

  @media (min-width: 640px) {
    .admin-nav {
      padding: 0.75rem 1.5rem;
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
