<script lang="ts">
  import SectionPageLayout from '$lib/features/shared/SectionPageLayout.svelte';
  import SchedulePlanner from '$lib/comp/schedule/SchedulePlanner.svelte';

  let { data } = $props();
  const schedule = $derived(data?.schedule);
  const categories = $derived(data?.categories ?? []);
  const pageDescription = $derived(data?.meta?.description ?? "Rox's weekly streaming schedule");
</script>

<SectionPageLayout title="Schedule" sectionId="schedule-page" description={pageDescription}
  subtitle="Rox’s weekly stream planner." viewTransitionName="section-schedule">
  {#if schedule?.days.length}
    <SchedulePlanner
      weekStartISO={schedule.weekStartISO}
      schedule={schedule.days}
      approxSpawnText={schedule.approxSpawnText}
      accuracyRate={schedule.accuracyRate}
      timezone={schedule.timezone}
      {categories}
      updatedAtISO={schedule.updatedAtISO}
      prevWeek={data?.prevWeek}
      nextWeek={data?.nextWeek}
      class="folio-planner"
    />
  {:else}
    <div class="no-week">
      <p>No published week to show right now.</p>
      <a href="https://www.twitch.tv/roxxannexp">Check Rox’s Twitch <span aria-hidden="true">↗</span></a>
    </div>
  {/if}
</SectionPageLayout>

<style>
  .no-week { border-block: 1px solid #564b4947; padding-block: 1rem; }
  .no-week p { width: auto; margin: 0; }
  .no-week a { display: inline-flex; align-items: center; min-height: 44px; gap: 0.5rem; color: inherit; text-underline-offset: 0.22em; }
</style>
