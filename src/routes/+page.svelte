<script lang="ts">
  import RoxPage from "$lib/comp/rox-page/RoxPage.svelte";
  
  let { data } = $props();
</script>

<RoxPage galleryItems={data.galleryItems} schedule={data.schedule} loreCards={data.loreCards} categories={data.categories} />
