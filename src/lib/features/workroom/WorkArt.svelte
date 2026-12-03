<script lang="ts">
  import type { Work } from './workroom';
  let { work, priority = false, sizes = '(max-width: 750px) 90vw, 50vw' }: {work:Work;priority?:boolean;sizes?:string}=$props();
  let failedSrc=$state<string|null>(null);
</script>

{#key work.image}
  {#if failedSrc===work.image}
    <div class="art-unavailable"><span>Image unavailable</span></div>
  {:else}
    <picture>
      {#if work.sources?.avif}<source type="image/avif" srcset={work.sources.avif} {sizes} />{/if}
      {#if work.sources?.webp}<source type="image/webp" srcset={work.sources.webp} {sizes} />{/if}
      <img src={work.image} alt={work.alt} width={work.width} height={work.height}
        loading={priority?'eager':'lazy'} fetchpriority={priority?'high':'auto'} decoding="async"
        referrerpolicy="no-referrer" onerror={() => { failedSrc=work.image; }} />
    </picture>
  {/if}
{/key}

<style>
  picture { display:block; min-width:0; width:100%; }
  img { display:block; margin:0; width:100%; height:auto; max-width:none; }
  .art-unavailable { display:grid; place-content:center; text-align:center; min-height:120px; padding:1rem; color:#1a241f; background:#eee8d6; }
</style>