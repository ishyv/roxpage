<script lang="ts">
 import { onMount } from 'svelte';
 import { page } from '$app/state';
 import WorkArt from '$lib/features/workroom/WorkArt.svelte';
 import WorkroomHeader from '$lib/features/workroom/WorkroomHeader.svelte';
 import { featured,kinds,parseSaved,typeLabel,type Kind } from '$lib/features/workroom/workroom';
 let { data }=$props();
 const select=$derived(featured(data.works));
 const companion=$derived(data.works.find(w=>w.slug==='to-do-list' && w.slug!==select?.slug));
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
 <section class="opening" aria-labelledby="room-title">
  <div class="opening-copy">
   <h1 id="room-title">Rox’s<br /><em>workroom.</em></h1>
   <p>Drawings, comics, and work made on and off stream.</p>
   <a class="begin" href={select?'/work/'+select.slug:'#works'}>{select?'Open the first drawing':'Browse the work'} <span aria-hidden="true">↗</span></a>
  </div>
  {#if select}
   <div class="table">
    {#if companion}
     <a class="under-study" href={'/work/'+companion.slug} aria-label={'Open '+companion.title}><WorkArt work={companion} sizes="260px" /></a>
    {/if}
    <a class="featured" href={'/work/'+select.slug} aria-label={'Open '+select.title}>
     <div class="study-print" style:view-transition-name={'work-print-'+select.slug}><WorkArt work={select} priority sizes="(max-width:750px) 80vw, 46vw" /></div>
     <span class="plate-caption">{select.title} <span aria-hidden="true">↗</span></span>
    </a>
   </div>
  {/if}
 </section>

 <section class="workbench" id="works" aria-labelledby="workbench-title">
  <div class="collection-heading">
   <h2 id="workbench-title">On the table<span>.</span></h2>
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
      <div class={['print-image', { tall: work.kind==='comics' }]} style:view-transition-name={work.slug!==select?.slug?'work-print-'+work.slug:undefined}><WorkArt {work} sizes="(max-width:700px) 50vw, 31vw" />{#if work.kind==='process'}<span class="play" aria-hidden="true">▶</span>{/if}</div>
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
 .workroom{--night:#192321;--ink:#192522;--cream:#f0ede0;--pale:#dce6dc;--accent:#ffcf70;display:block;color:#f5f1df;background:var(--night);font:15px/1.5 system-ui,sans-serif}
 .workroom a{color:inherit;background-image:none;text-shadow:none;text-decoration:none}
 .workroom a:focus-visible,.workroom input:focus-visible,.workroom button:focus-visible{outline:2px solid #df9143;outline-offset:4px}
 .opening,.workbench,.after-hours{margin:0!important;}
 .opening{overflow:clip;width:min(100%,1600px);padding:clamp(45px,6.4vw,110px) clamp(22px,5.2vw,90px) clamp(75px,10vw,140px)!important;margin-inline:auto!important;display:grid;grid-template-columns:.86fr 1.14fr;align-items:center;min-height:min(820px,82svh);isolation:isolate}
 .opening-copy{position:relative;z-index:2}
 h1{color:#f2eddb;font:400 clamp(76px,10.9vw,164px)/.75 ETBook,Georgia,serif;letter-spacing:-.085em;margin:0 0 27px}
 h1 em{color:#ffcf70;font-weight:400}
 .opening p{color:#c7d4c9;font-size:clamp(.95rem,1.45vw,1.2rem);max-width:30ch;margin:0 0 21px;width:auto}
 .begin{display:inline-flex;align-items:center;justify-content:space-between;gap:24px;min-height:48px;background:#ffcf70!important;color:#192522!important;font-weight:800;padding:0 14px}
 .begin:hover{background:#ffde9a!important}
 .table{position:relative;min-width:0;min-height:clamp(460px,45vw,660px);isolation:isolate;display:grid;place-items:center}
 .table:before{content:'';position:absolute;inset:-17% -14% -19% -27%;z-index:-2;background:radial-gradient(ellipse 53% 48% at 45% 43%,#75978557,transparent 98%);pointer-events:none}
 .featured{display:block;position:relative;z-index:2;width:min(76%,505px);transform:rotate(-7deg) translateX(-7%);box-shadow:0 30px 85px #050a0570,0 5px 14px #05080586;background:#e1e8d9;color:#182521!important;padding:clamp(6px,1.35vw,18px) clamp(6px,1.35vw,18px) 0}
 .study-print{background:#e1e8d9;min-height:130px;}
 .plate-caption{min-height:40px;display:flex;align-items:center;justify-content:space-between;padding:0 2px;font-weight:730;font-size:.85rem}
 .under-study{display:block;position:absolute;right:1%;bottom:2%;z-index:1;width:min(43%,265px);transform:rotate(13deg);background:#e9bf61;box-shadow:0 12px 44px #060a086b;padding:8px 8px 15px}
 .featured:hover .plate-caption,.under-study:focus-visible {text-decoration:underline;text-underline-offset:.25em}
 .workbench{background:#eeeadc;color:var(--ink);padding:clamp(45px,6vw,91px) clamp(20px,6vw,100px) clamp(45px,8vw,106px)!important}
 .collection-heading{display:flex;align-items:end;justify-content:space-between;gap:1rem;max-width:1370px;margin:auto}
 .workbench h2,.after-hours h2{color:inherit;margin:0;font:400 clamp(47px,6.9vw,108px)/.82 ETBook,Georgia,serif;letter-spacing:-.07em}
 .workbench h2 span{color:#875216}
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
  .opening{grid-template-columns:1fr;gap:9px;min-height:0;padding:36px 21px 61px!important}
  .opening-copy{padding-left:4px}
  h1{font-size:clamp(62px,15.9vw,108px);margin-bottom:15px}
  .opening p{margin-bottom:14px;font-size:.89rem;max-width:34ch}
  .table{min-height:0;display:grid;padding-top:16px}
  .featured{width:min(72%,346px);transform:translateX(-9%) rotate(-7deg)}
  .under-study{width:min(41%,197px);bottom:-4%;right:2%}
  .plate-caption{min-height:31px;font-size:.77rem}
  .collection-heading{align-items:start;flex-direction:column}
  .workbench .search-field{width:min(89vw,340px)}
  input[type=search]{width:100%}
  .work-types{margin-top:1.1rem}
  .prints{grid-template-columns:repeat(2,minmax(0,1fr))}
  .after-hours{align-items:flex-start;flex-direction:column}
 }
 @media(prefers-reduced-motion:no-preference){.featured,.under-study{transition:transform .22s ease}.featured:hover{transform:rotate(-4deg) translateX(-7%)}.under-study:hover{transform:rotate(10deg) translateY(-5px)}}
</style>