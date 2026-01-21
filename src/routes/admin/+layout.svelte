<script lang="ts">
  let { children } = $props();
</script>

<div class="admin-layout">
  <nav class="admin-nav">
    <a href="/admin/schedule" class="nav-brand font-serif">
      <span class="brand-icon">📓</span>
      <span>Rox Admin</span>
    </a>
    <div class="nav-links font-sans">
      <a href="/admin/schedule" class="nav-link">Schedule</a>
      <a href="/admin/lore" class="nav-link">Lore</a>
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
  }

  .admin-nav {
    background: var(--color-ink-blue);
    color: var(--color-paper);
    padding: 0.875rem 2rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    box-shadow: 0 2px 8px rgba(44, 62, 80, 0.15);
  }

  .nav-brand {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--color-paper);
    text-decoration: none;
    font-size: 1.125rem;
    font-weight: 600;
  }

  .brand-icon {
    font-size: 1.25rem;
  }

  .nav-links {
    display: flex;
    gap: 1.25rem;
  }

  .nav-link {
    color: var(--color-sky-blue);
    text-decoration: none;
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 0.25rem 0;
    border-bottom: 1px solid transparent;
    transition: all 0.2s ease;
  }

  .nav-link:hover {
    color: var(--color-paper);
    border-bottom-color: var(--color-gold-foil);
  }

  .nav-link-external {
    color: var(--color-paper);
    opacity: 0.7;
  }

  .nav-link-external:hover {
    opacity: 1;
  }

  .admin-main {
    max-width: 1400px;
    margin: 0 auto;
  }
</style>
