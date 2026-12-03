<script lang="ts">
 import WorkArt from '$lib/features/workroom/WorkArt.svelte';
 import SaveWork from '$lib/features/workroom/SaveWork.svelte';
 import WorkroomHeader from '$lib/features/workroom/WorkroomHeader.svelte';
 import { typeLabel } from '$lib/features/workroom/workroom';
 let { data }=$props();
 const work=$derived(data.work);
 const comic=$derived(work.kind==='comics');
</script>
<svelte:head><title>{work.title} · RoxxanneXP</title></svelte:head>

<main class="room">
 <WorkroomHeader />
 <div class={['detail', { comic }]}>
  <a class="back" href="/#works">← All work</a>
  <figure class="plate" style:view-transition-name={'work-print-'+work.slug}><WorkArt {work} priority sizes="(max-width:760px) 92vw, 54vw" /></figure>
  <div class="copy">
   <p class="medium">{typeLabel(work.kind)}{#if work.source?.date}<span> · </span><time datetime={work.source.date}>{new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(work.source.date))}</time>{/if}</p>
   <h1>{work.title}</h1>
   {#if work.description}<p class="description">{work.description}</p>{/if}
   <div class="actions">
    {#if work.source}
     <a class="primary" href={work.source.url}>{work.source.label} ↗</a>
    {:else}
     <a class="primary" href={work.original}>{comic?'Open original comic':'View original image'} ↗</a>
    {/if}
    {#key work.slug}<SaveWork slug={work.slug} />{/key}
   </div>
   {#if work.source}<a class="credit" href="https://www.youtube.com/@RoxxanneXP">Source: RoxxanneXP on YouTube</a>
   {:else}<p class="credit">From RoxPage’s artwork archive.</p>{/if}
  </div>
 </div>

 {#if data.related.length}
  <section class="next" aria-labelledby="related">
   <h2 id="related">Keep looking.</h2>
   <div class="related">
    {#each data.related as item (item.slug)}
     <a href={'/work/'+item.slug}>
      <div class="related-image"><WorkArt work={item} sizes="(max-width:760px) 29vw, 30vw" /></div>
      <span>{item.title} <span aria-hidden="true">↗</span></span>
     </a>
    {/each}
   </div>
  </section>
 {/if}
 <footer><a href="/#works">All work</a><a href="/schedule">Schedule</a><a href="/links">Find Rox elsewhere</a></footer>
</main>

<style>
 .room{background:#192321;color:#f5f1df;font:15px/1.5 system-ui,sans-serif;min-height:100svh}
 .room a{text-shadow:none;background-image:none;color:inherit;text-decoration:none}
 .room a:focus-visible,.room :global(button:focus-visible){outline:2px solid #df9143;outline-offset:4px}
 .detail{background:#eeeadc;color:#192522;padding:clamp(19px,4vw,60px) clamp(18px,6vw,98px) clamp(39px,7vw,110px);display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);grid-template-areas:'back back' 'art copy';align-items:center;gap:clamp(12px,4vw,66px);}
 .back{grid-area:back;width:max-content;min-height:44px;display:flex;align-items:center;font-weight:750;}
 .back:hover,.credit:hover,footer a:hover{text-decoration:underline;text-underline-offset:.23em}
 .plate{grid-area:art;display:grid;place-items:center;margin:0;background:#dce6dc;min-height:145px;padding:clamp(14px,2vw,26px);max-width:none}
 .plate :global(img){max-height:min(75vh,860px);max-width:100%;width:100%;object-fit:contain;}
 .detail.comic .plate :global(img){max-height:none;max-width:680px;margin-inline:auto;}
 .copy{grid-area:copy;min-width:0;align-self:start;padding-top:clamp(16px,6vw,83px)}
 .medium,.credit{font-size:.8rem;color:#42554b;width:auto}
 .medium{font-weight:700;margin:0 0 10px}
 .copy h1,.next h2{font:400 clamp(51px,7.2vw,116px)/.82 ETBook,Georgia,serif;color:inherit;letter-spacing:-.075em;margin:0 0 22px;overflow-wrap:anywhere}
 .description{font-size:clamp(.98rem,1.42vw,1.18rem);width:auto;max-width:40ch;margin:0 0 22px;color:#394b41}
 .actions{display:flex;flex-wrap:wrap;gap:9px;margin:0 0 16px;align-items:center;font-size:.88rem}
 .primary{display:inline-flex;align-items:center;min-height:44px;background:#263d32;color:#fff1ca!important;padding:0 13px;}
 .primary:hover{background:#3b5647}
 .credit{display:block!important;margin:0}
 .next{padding:clamp(38px,6vw,90px) clamp(18px,6vw,98px)!important;margin:0!important;background:#dfe7dd;color:#192522}
 .next h2{font-size:clamp(43px,6vw,91px);margin-bottom:20px}
 .related{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(9px,2.1vw,28px)}
 .related a{min-width:0;font-weight:700;font-size:clamp(.76rem,1.4vw,1.04rem)}
 .related a>span{display:block;margin-top:9px}
 .related-image{aspect-ratio:1.3;display:grid;place-items:center;background:#eee9d4;overflow:hidden;padding:7px}
 .related-image :global(picture),.related-image :global(img){width:100%;height:100%;object-fit:contain;overflow:hidden}
 footer{display:flex;gap:18px;flex-wrap:wrap;padding:24px clamp(18px,6vw,98px)}
 @media(max-width:760px){.detail{grid-template-columns:minmax(0,1fr);grid-template-areas:'back' 'art' 'copy';gap:10px}.plate{padding:10px}.plate :global(img){max-height:65svh}.copy{padding-top:14px}.copy h1{margin-bottom:12px}.description{margin-bottom:16px}.detail.comic .plate{padding:4px}}
</style>