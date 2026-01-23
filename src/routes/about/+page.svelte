<!--
  /about route page
  
  Dedicated page for the About section.
-->
<script lang="ts">
  import SectionPageLayout from "$lib/features/shared/SectionPageLayout.svelte";
  import About from "$lib/comp/rox-page/sections/About.svelte";
</script>

<SectionPageLayout
  title="About"
  sectionId="about-page"
  viewTransitionName="section-about"
  description="Character sheet and bio information for Rox, VTuber and artist."
>
  <About />
</SectionPageLayout>
