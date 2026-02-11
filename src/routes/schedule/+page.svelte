<!--
  /schedule route page
  
  Standalone planner page with OG image support for Discord link previews.
-->
<script lang="ts">
  import { goto, preloadCode, preloadData } from '$app/navigation';
  import SchedulePlanner from '$lib/comp/schedule/SchedulePlanner.svelte';

  let { data } = $props();
  let isHomePrefetched = $state(false);

  const schedule = $derived(data?.schedule);
  const categories = $derived(data?.categories ?? []);
  const pageDescription = $derived(data?.meta?.description ?? "Rox's weekly streaming schedule");

  async function preloadHomeRoute() {
    if (isHomePrefetched) return;
    isHomePrefetched = true;
    await Promise.allSettled([preloadCode('/'), preloadData('/')]);
  }

  function handleBackToHome() {
    goto('/', { state: { restoreScroll: true } });
  }
</script>

<svelte:head>
  <title>Schedule | Rox</title>
  <meta name="description" content={pageDescription} />
</svelte:head>

<div class="schedule-page">
  <!-- Atmosphere overlays provided by root layout -->

  <!-- Back navigation -->
  <nav class="page-nav" aria-label="Page navigation">
    <button
      type="button"
      class="back-link font-sans"
      onclick={handleBackToHome}
      onpointerenter={preloadHomeRoute}
      onfocus={preloadHomeRoute}
    >
      <svg class="back-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M19 12H5M12 19l-7-7 7-7"/>
      </svg>
      <span>Back to Home</span>
    </button>
  </nav>

  <main
    id="schedule-page"
    class="page-content"
    style="view-transition-name: section-schedule"
  >
    <SchedulePlanner
      weekStartISO={schedule?.weekStartISO ?? ''}
      schedule={schedule?.days ?? []}
      approxSpawnText={schedule?.approxSpawnText}
      accuracyRate={schedule?.accuracyRate}
      timezone={schedule?.timezone}
      {categories}
      updatedAtISO={schedule?.updatedAtISO}
      prevWeek={data?.prevWeek}
      nextWeek={data?.nextWeek}
    />
  </main>
</div>

<style>
  .schedule-page {
    min-height: 100svh;
    background: var(--color-paper);
    font-family: var(--font-family-sans);
    color: var(--color-text);
    position: relative;
  }

  @supports not (min-height: 100svh) {
    .schedule-page {
      min-height: 100vh;
    }
  }

  .page-nav {
    position: sticky;
    top: 0;
    z-index: 100;
    background: var(--color-paper-warm);
    background: color-mix(in oklab, var(--color-paper-warm) 95%, transparent);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    padding: 0.75rem 1rem;
    border-bottom: 1px solid var(--color-border);
    box-shadow: var(--shadow-ambient);
  }

  .back-link {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 1rem;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-soft);
    color: var(--color-ink);
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: all var(--transition-smooth);
  }

  .back-link:hover {
    background: var(--color-paper-edge);
    transform: translateX(-2px);
    box-shadow: var(--shadow-page);
  }

  .back-link:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .back-icon {
    width: 1rem;
    height: 1rem;
  }

  .page-content {
    position: relative;
    z-index: 1;
    max-width: 1400px;
    margin: 0 auto;
    padding: 2rem 1rem 4rem;
  }

  @media (min-width: 768px) {
    .page-content {
      padding: 3rem 2rem 5rem;
    }

    .page-nav {
      padding: 1rem 2rem;
    }
  }
</style>
