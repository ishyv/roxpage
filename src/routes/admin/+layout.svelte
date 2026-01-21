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
    background: var(--color-paper-edge);
    background-image: radial-gradient(circle at center, transparent, rgba(93, 64, 55, 0.05));
    border-top: 4px solid var(--color-ink-blue);
  }

  .admin-nav {
    background: var(--color-paper);
    color: var(--color-ink-blue);
    padding: 0.75rem 2rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--color-border);
    box-shadow: var(--shadow-page);
    position: sticky;
    top: 0;
    z-index: 50;
  }

  .nav-brand {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    color: var(--color-ink-blue);
    text-decoration: none;
    font-size: 1.25rem;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  .brand-icon {
    font-size: 1.25rem;
  }

  .nav-links {
    display: flex;
    gap: 1.25rem;
  }

  .nav-link {
    color: var(--color-text-muted);
    text-decoration: none;
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    padding: 0.5rem 0;
    border-bottom: 2px solid transparent;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .nav-link:hover {
    color: var(--color-ink-blue);
    border-bottom-color: var(--color-gold-foil);
  }

  .nav-link.active {
    color: var(--color-ink-blue);
    border-bottom-color: var(--color-ink-blue);
  }

  .nav-link-external {
    color: var(--color-paper);
    opacity: 0.7;
  }

  .nav-link-external:hover {
    opacity: 1;
  }

  .admin-main {
    max-width: 1440px;
    margin: 0 auto;
    padding: 2rem 1.5rem;
  }
</style>
