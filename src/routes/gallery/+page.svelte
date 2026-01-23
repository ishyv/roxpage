<!--
  /gallery route page
  
  Dedicated page for the Gallery section with gallery items.
-->
<script lang="ts">
  import SectionPageLayout from "$lib/features/shared/SectionPageLayout.svelte";
  import Gallery from "$lib/comp/rox-page/sections/Gallery.svelte";
  
  let { data } = $props();
</script>

<SectionPageLayout
  title="Gallery"
  sectionId="gallery-page"
  viewTransitionName="section-gallery"
  description="Art gallery - fan art and memories from the stream."
>
  <Gallery items={data?.galleryItems ?? []} />
</SectionPageLayout>
