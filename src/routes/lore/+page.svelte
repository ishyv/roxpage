<!--
  /lore route page
  
  Dedicated page for the Lore section with lore card data.
-->
<script lang="ts">
  import SectionPageLayout from "$lib/features/shared/SectionPageLayout.svelte";
  import Lore from "$lib/comp/rox-page/sections/Lore.svelte";
  
  let { data } = $props();
</script>

<SectionPageLayout
  title="Lore"
  sectionId="lore-page"
  subtitle="Chapters from the Reading Corner."
  description="The reading corner - chapters of Rox's story."
>
  <Lore class="folio-lore" loreCards={data?.loreCards ?? []} />
</SectionPageLayout>
