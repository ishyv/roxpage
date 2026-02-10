<!--
  /schedule route page
  
  Standalone planner page with OG image support for Discord link previews.
-->
<script lang="ts">
  import { goto } from '$app/navigation';
  import SchedulePlanner from '$lib/comp/schedule/SchedulePlanner.svelte';

  let { data } = $props();

  const schedule = $derived(data?.schedule);
  const categories = $derived(data?.categories ?? []);

  // OG image URL with cache busting
  const ogImageUrl = $derived.by(() => {
    const base = 'https://rox.hyvnt.dev/api/og/schedule.png';
    if (schedule?.updatedAtISO) {
      const ts = new Date(schedule.updatedAtISO).getTime();
      return `${base}?v=${ts}`;
    }
    return base;
  });

  // Dynamic description for OG tags
  const ogDescription = $derived.by(() => {
    if (!schedule) return "Rox's weekly streaming schedule";
    const parts: string[] = [];
    if (schedule.weekStartISO) {
      const [y, m, d] = schedule.weekStartISO.split('-').map(Number);
      const start = new Date(Date.UTC(y, m - 1, d));
      const end = new Date(Date.UTC(y, m - 1, d + 6));
      const fmt = (dt: Date) => dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
      parts.push(`${fmt(start)} — ${fmt(end)}`);
    }
    if (schedule.approxSpawnText) {
      parts.push(schedule.approxSpawnText);
    }
    return parts.join(' · ') || "Rox's weekly streaming schedule";
  });

  function handleBackToHome() {
    goto('/', { state: { restoreScroll: true } });
  }
</script>

<svelte:head>
  <title>Schedule | Rox</title>
  <meta name="description" content={ogDescription} />

  <meta property="og:type" content="website" />
  <meta property="og:title" content="Rox's Weekly Schedule" />
  <meta property="og:description" content={ogDescription} />
  <meta property="og:image" content={ogImageUrl} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:url" content="https://rox.hyvnt.dev/schedule" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Rox's Weekly Schedule" />
  <meta name="twitter:description" content={ogDescription} />
  <meta name="twitter:image" content={ogImageUrl} />
</svelte:head>

<div class="schedule-page">
  <!-- Atmosphere overlays provided by root layout -->

  <!-- Back navigation -->
  <nav class="page-nav" aria-label="Page navigation">
    <button
      type="button"
      class="back-link font-sans"
      onclick={handleBackToHome}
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
