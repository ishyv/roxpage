<script lang="ts">
  import GalleryPage from "$lib/features/gallery/GalleryPage.svelte";
  
  let { data } = $props();
</script>

<svelte:head>
  <title>Gallery | Rox</title>
  <meta
    name="description"
    content="Browse the full gallery of Rox artwork and fan art"
  />
</svelte:head>

<GalleryPage items={data.galleryItems} unavailable={data.galleryUnavailable} />
