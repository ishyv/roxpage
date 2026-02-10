<!--
  WeekNav.svelte
  
  Prev/next week navigation for the schedule planner page.
-->
<script lang="ts">
  interface AdjacentWeek {
    id: string;
    weekStartISO: string;
  }

  interface Props {
    weekLabel?: string;
    prevWeek?: AdjacentWeek | null;
    nextWeek?: AdjacentWeek | null;
    class?: string;
  }

  let {
    weekLabel = '',
    prevWeek = null,
    nextWeek = null,
    class: className = '',
  }: Props = $props();

  function formatWeekLabel(iso: string): string {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  }
</script>

<nav class="week-nav {className}" aria-label="Week navigation">
  {#if prevWeek}
    <a
      class="week-nav-btn prev font-sans"
      href="/schedule?week={prevWeek.id}"
      aria-label="Previous week: {formatWeekLabel(prevWeek.weekStartISO)}"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M15 18l-6-6 6-6" />
      </svg>
      <span class="nav-label">{formatWeekLabel(prevWeek.weekStartISO)}</span>
    </a>
  {:else}
    <div class="week-nav-spacer"></div>
  {/if}

  <span class="week-current font-serif">{weekLabel}</span>

  {#if nextWeek}
    <a
      class="week-nav-btn next font-sans"
      href="/schedule?week={nextWeek.id}"
      aria-label="Next week: {formatWeekLabel(nextWeek.weekStartISO)}"
    >
      <span class="nav-label">{formatWeekLabel(nextWeek.weekStartISO)}</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M9 18l6-6-6-6" />
      </svg>
    </a>
  {:else}
    <div class="week-nav-spacer"></div>
  {/if}
</nav>

<style>
  .week-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.5rem 0;
  }

  .week-current {
    font-size: 1rem;
    font-weight: 600;
    color: var(--color-ink);
    text-align: center;
    flex: 1;
    white-space: nowrap;
  }

  .week-nav-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.375rem 0.625rem;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-soft);
    color: var(--color-ink-muted);
    font-size: 0.7rem;
    font-weight: 500;
    text-decoration: none;
    cursor: pointer;
    transition: all var(--transition-smooth);
    white-space: nowrap;
  }

  .week-nav-btn:hover {
    background: var(--color-paper-edge);
    color: var(--color-ink);
    box-shadow: var(--shadow-page);
  }

  .week-nav-btn:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .week-nav-btn svg {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
  }

  .week-nav-spacer {
    width: 80px;
    flex-shrink: 0;
  }

  .nav-label {
    display: inline;
  }

  @media (max-width: 480px) {
    .nav-label {
      display: none;
    }

    .week-nav-btn {
      padding: 0.375rem;
    }

    .week-current {
      font-size: 0.85rem;
    }
  }
</style>
