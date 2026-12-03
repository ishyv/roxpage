<script lang="ts">
 import { onMount } from 'svelte';
 import { page } from '$app/state';
 import InkOpening from '$lib/features/workroom/InkOpening.svelte';
 import WorkArt from '$lib/features/workroom/WorkArt.svelte';
 import WorkroomHeader from '$lib/features/workroom/WorkroomHeader.svelte';
 import { featured,kinds,parseSaved,typeLabel,type Kind } from '$lib/features/workroom/workroom';
 let { data }=$props();
 const cut=$derived(data.works.find(w=>w.slug==='pencil-and-color'));
 const select=$derived(cut ?? featured(data.works));
 const category=$derived(page.url.searchParams.get('type')??'all');
 const query=$derived(page.url.searchParams.get('q')?.trim().slice(0,100)??'');
 let saved=$state<string[]>([]);
 let hydrated=$state(false);
 const matching=$derived(data.works.filter(w=>{
  const fits=category==='all'||category===w.kind||(category==='saved'&&saved.includes(w.slug))||!['saved',...kinds.map(k=>k.id)].includes(category);
  return fits&&(!query||[w.title,w.alt,w.description].filter(Boolean).join(' ').toLowerCase().includes(query.toLowerCase()));
 }));
 onMount(()=>{
  const sync=()=>{try{saved=parseSaved(localStorage.getItem('rox-workroom-saved-v1'));}catch{saved=[];}};
  sync();hydrated=true;
  addEventListener('storage',sync);
  addEventListener('pageshow',sync);
  return()=>{removeEventListener('storage',sync);removeEventListener('pageshow',sync);};
 });
 function browse(type:Kind|'all'|'saved'){
  const params=new URLSearchParams();
  if(type!=='all')params.set('type',type);
  if(query)params.set('q',query);
  return '/'+(params.size?'?'+params.toString():'')+'#works';
 }
</script>

<svelte:head><title>RoxxanneXP’s Workroom</title><meta name="description" content="Drawings, comics, and process from RoxxanneXP. Explore the artwork or catch Rox on stream." /></svelte:head>

<main class="workroom">
 <WorkroomHeader />
 <InkOpening work={select} cut={Boolean(cut)} />

 <section class="workbench" id="works" aria-labelledby="workbench-title">
  <div class="collection-heading">
   <h2 id="workbench-title">Gallery</h2>
   <form method="GET" action="/#works" role="search" data-sveltekit-reload>
    {#if category!=='all'}<input type="hidden" name="type" value={category} />{/if}
    <label for="work-search">Find a piece</label>
    <div class="search-field"><input id="work-search" name="q" type="search" defaultValue={query} placeholder="Title or subject" maxlength="100" /><button>Search</button></div>
   </form>
  </div>
  <nav class="work-types" aria-label="Type of work">
   <a href={browse('all')} aria-current={category==='all'?'page':undefined}>All work</a>
   {#each kinds as k (k.id)}<a href={browse(k.id)} aria-current={category===k.id?'page':undefined}>{k.label}</a>{/each}
   {#if hydrated || category==='saved'}<a href={browse('saved')} aria-current={category==='saved'?'page':undefined}>Saved{saved.length?' ('+saved.length+')':''}</a>{/if}
  </nav>
  {#if data.artworkUnavailable}<p class="notice">The artwork registry is temporarily unavailable. Rox’s process videos are still listed.</p>{/if}
  {#if matching.length}
   <div class="prints">
    {#each matching as work (work.slug)}
     <a class={['print', { film: work.kind==='process' }]} href={'/work/'+work.slug}>
      <div class={['print-image', { tall: work.kind==='comics' }]} style:view-transition-name={'work-print-'+work.slug}><WorkArt {work} sizes="(max-width:700px) 50vw, 31vw" />{#if work.kind==='process'}<span class="play" aria-hidden="true">▶</span>{/if}</div>
      <div class="print-caption"><span>{work.title}<small>{typeLabel(work.kind)}</small></span><span aria-hidden="true">↗</span></div>
     </a>
    {/each}
   </div>
  {:else}
   <p class="notice">{category==='saved'?'No saved work on this device. Open a piece and use Save to put it here.':'No pieces match that search.'} <a href="/#works">See all work</a></p>
  {/if}
 </section>
 <section class="after-hours" aria-labelledby="stream-title">
  <div><h2 id="stream-title">Catch Rox on stream.</h2><p>{data.schedule?'See the published schedule for stream times.':'No schedule to show here right now. Watch on Twitch or check the schedule page.'}</p></div>
  <div class="stream-actions"><a href="https://www.twitch.tv/roxxannexp">Watch on Twitch ↗</a><a href="/schedule">Stream schedule →</a></div>
 </section>
 <footer class="room-footer"><span>RoxxanneXP</span><nav aria-label="More about Rox"><a href="/archive#about">About</a><a href="/lore">Lore</a><a href="/links">Links</a><a href="/gallery">Gallery archive</a></nav></footer>
</main>

<style>
 .workroom{--night:#17181b;--ink:#19212e;--cream:#f0ede0;--pale:#dce6dc;--accent:#ffcf70;display:block;color:#f5f1df;background:var(--night);font:15px/1.5 system-ui,sans-serif}
 .workroom a{color:inherit;background-image:none;text-shadow:none;text-decoration:none}
 .workroom a:focus-visible,.workroom input:focus-visible,.workroom button:focus-visible{outline:2px solid #df9143;outline-offset:4px}
 .workbench,.after-hours{margin:0!important;}
 .workbench{background:#fcfcf5;color:var(--ink);padding:clamp(31px,5vw,78px) clamp(20px,6vw,100px) clamp(45px,8vw,106px)!important}
 .collection-heading{display:flex;align-items:end;justify-content:space-between;gap:1rem;max-width:1370px;margin:auto}
 .workbench h2,.after-hours h2{color:inherit;margin:0;font:400 clamp(47px,6.9vw,108px)/.82 ETBook,Georgia,serif;letter-spacing:-.07em}
 .workbench h2{font:900 clamp(47px,6.9vw,104px)/.86 Arial,'Segoe UI',sans-serif;letter-spacing:-.098em}
 form{display:grid;gap:6px;font-size:.78rem}
 form label{font-weight:800}
 .search-field{display:flex;gap:0}
 input[type=search]{min-width:0;width:min(22vw,213px);min-height:44px;background:transparent;border:1px solid #5462598f;padding:0 8px;color:inherit;font:inherit}
 form button{min-height:44px;padding:0 8px;border:1px solid #5462598f;border-inline-start:0;background:#1d2924;color:#f7f1df;font:inherit;cursor:pointer}
 .work-types{display:flex;flex-wrap:wrap;gap:0 clamp(12px,3.3vw,47px);margin:1.6rem auto 1.2rem;max-width:1370px;border-block:1px solid #43554c5e}
 .work-types a{display:inline-flex;align-items:center;min-height:44px;font-size:.87rem}
 .work-types a[aria-current]{text-decoration:underline;text-underline-offset:.42em;text-decoration-thickness:2px;font-weight:750}
 .prints{max-width:1370px;margin:auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(14px,3vw,44px) clamp(12px,2vw,30px)}
 .print{display:block;min-width:0}
 .print-image{display:grid;place-items:center;position:relative;overflow:hidden;background:#dce6dc;aspect-ratio:1.18;padding:8px}
 .print:nth-child(4n+2) .print-image{background:#e8d2a5}
 .print:nth-child(4n+3) .print-image{background:#d1ddd4}
 .print.film .print-image{background:#202a25}
 .print-image :global(picture){width:100%;height:100%;overflow:hidden}
 .print-image :global(img){width:100%;height:100%;object-fit:contain;max-height:100%}
 .print-image.tall :global(img){object-position:center}
 .print-caption{display:flex;justify-content:space-between;align-items:start;gap:6px;font-size:clamp(.86rem,1.3vw,1.15rem);font-weight:760;padding:9px 0}
 .print-caption small{display:block;color:#48584e;font-weight:500;font-size:.7rem}
 .print:hover .print-caption>span:first-child{text-decoration:underline;text-underline-offset:.2em}
 .play{position:absolute;bottom:8px;left:8px;display:grid;place-items:center;width:31px;height:29px;background:#192321;color:#ffcf70;font-size:.8rem}
 .notice{width:auto;max-width:1370px;margin:1.3rem auto;color:#35493e}
 .notice a{text-decoration:underline}
 .after-hours{background:#22372d;padding:clamp(36px,6vw,90px) clamp(20px,6vw,100px)!important;display:flex;justify-content:space-between;align-items:center;gap:25px;color:#f0e9d5}
 .after-hours h2{font-size:clamp(37px,5.2vw,76px)}
 .after-hours p{width:auto;margin:14px 0 0;color:#cbd8cb}
 .stream-actions{display:grid;min-width:160px;gap:8px}.stream-actions a{display:inline-flex;align-items:center;min-height:44px;border-bottom:1px solid #a4bba985}
 .room-footer{display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:26px clamp(20px,6vw,100px);color:#d8e1d5}
 .room-footer nav{display:flex;flex-wrap:wrap;gap:1rem}
 @media(max-width:750px){
  .collection-heading{align-items:start;flex-direction:column}
  .workbench .search-field{width:min(89vw,340px)}
  input[type=search]{width:100%}
  .work-types{margin-top:1.1rem}
  .prints{grid-template-columns:repeat(2,minmax(0,1fr))}
  .after-hours{align-items:flex-start;flex-direction:column}
 }
 @media(prefers-reduced-motion:reduce){:global(html:has(.workroom)){scroll-behavior:auto!important}}
</style>