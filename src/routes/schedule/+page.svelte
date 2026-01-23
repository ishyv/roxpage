<!--
  /schedule route page
  
  Dedicated page for the Schedule section with schedule data.
-->
<script lang="ts">
  import SectionPageLayout from "$lib/features/shared/SectionPageLayout.svelte";
  import Schedule from "$lib/comp/rox-page/sections/Schedule.svelte";
  
  let { data } = $props();
</script>

<SectionPageLayout
  title="Schedule"
  sectionId="schedule-page"
  viewTransitionName="section-schedule"
  description="Weekly streaming schedule - find out when Rox goes live."
>
  <Schedule 
    schedule={data?.schedule?.days ?? []}
    approxSpawnText={data?.schedule?.approxSpawnText}
    accuracyRate={data?.schedule?.accuracyRate}
    timezone={data?.schedule?.timezone}
    categories={data?.categories ?? []}
  />
</SectionPageLayout>
