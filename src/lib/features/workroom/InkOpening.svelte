<script lang="ts">
  import WorkArt from './WorkArt.svelte';
  import type { Work } from './workroom';

  let { work, cut = false }: { work?: Work; cut?: boolean } = $props();
</script>

<section class={['entrance', { cut }]} data-ink-scene aria-labelledby="ink-title">
  <div class="projector">
    <div class="frame">
      <div class="paper">
        {#if cut}
          <svg class="ruling" viewBox="0 0 1280 720" preserveAspectRatio="none" aria-hidden="true">
            <path class="margin-line" d="M130 -30 L143 750"/>
            <path d="M-10 173 Q305 185 747 123 M-10 242 Q361 246 775 190 M-10 309 Q365 323 806 258 M-10 379 Q395 390 833 326 M-10 452 Q416 461 859 404 M-10 529 Q438 540 890 483 M-10 611 Q433 615 921 565"/>
          </svg>
        {/if}
        {#if work}
          <div class="picture-window" data-ink-window>
            <WorkArt {work} priority sizes="(max-width: 740px) 100vw, 94vw" />
          </div>
        {/if}
        <div class="ink-title">
          <h1 id="ink-title" aria-label="RoxxanneXP">Roxxanne<span>XP</span></h1>
          <p>Drawings, comics &amp; streams</p>
        </div>
      </div>
      <div class="edge">
        {#if work}
          <a class="see-work" href={'/work/' + work.slug}>Open {work.title} <span aria-hidden="true">↗</span></a>
        {/if}
        <a class="browse" href="#works">Browse the collection <span aria-hidden="true">↓</span></a>
      </div>
    </div>
  </div>
</section>

<style>
  .entrance{--projector:#17181b;--graphite:#19212e;--paper:#fdfffd;--gold:#ffc66b;color:#f9f4e7;background:var(--projector);margin:0!important;padding:0!important}
  .projector{display:grid;place-items:center;padding:0 clamp(0px,3vw,50px);min-width:0}
  .frame{width:min(100%,1500px,calc((100svh - 108px) * 1.7778));container-type:inline-size;min-width:0}
  .paper{position:relative;display:grid;grid-template-columns:.88fr 1.12fr;align-items:center;background:var(--paper);color:var(--graphite);overflow:hidden;isolation:isolate;min-height:clamp(240px,48vw,740px)}
  .picture-window{grid-area:1 / 2;z-index:1;min-width:0;align-self:stretch;display:grid;place-items:center;background:#fff6e7}
  .picture-window :global(img){display:block;width:100%;height:auto}
  .ruling{display:none}
  .ink-title{grid-area:1 / 1;z-index:2;min-width:0;padding:10% 4% 10% 10%;pointer-events:none}
  h1{font-family:Arial,'Segoe UI',sans-serif;font-weight:900;letter-spacing:-.106em;font-size:clamp(2rem,8.2cqw,9.2rem);line-height:.84;margin:0;color:#17181b;text-transform:none;white-space:nowrap}
  h1 span{display:block;color:#962d30;font:900 .58em/.98 Arial,'Segoe UI',sans-serif;letter-spacing:-.09em;margin-top:.12em}
  .ink-title p{color:#253651;font:620 clamp(.83rem,1.6cqw,1.12rem)/1.35 system-ui,sans-serif;margin:.9em 0 0;width:auto}
  .edge{display:flex;justify-content:space-between;flex-wrap:wrap;gap:0 13px;padding:0 clamp(13px,2vw,24px);border-bottom:1px solid #9ba0af81}
  .edge a{color:#f9f4e7;display:inline-flex;align-items:center;gap:.6em;text-decoration:none;min-height:52px;font:650 clamp(.76rem,1.55cqw,1.04rem)/1.2 system-ui,sans-serif}
  .edge a:hover{text-decoration:underline;text-underline-offset:.23em}
  .edge .browse{color:var(--gold);margin-inline-start:auto}
  .edge a:focus-visible{outline-color:var(--gold);outline-offset:-1px}
  .edge a span{color:var(--gold);font-size:1.15em}
  @supports (animation-timeline: view()) and (animation-range: contain) {
    @media (prefers-reduced-motion:no-preference) and (min-height:560px) {
      .entrance.cut{height:182svh;--reveal-distance:67svh;view-timeline-name:--ink-scene;view-timeline-axis:block}
      .cut .projector{position:sticky;top:0;height:100svh;align-content:start;padding-block-start:12px}
      .cut .paper{display:block;min-height:0;aspect-ratio:16 / 9}
      .cut .picture-window{position:absolute;inset:0;background:transparent;clip-path:polygon(50.6% 0,100% 0,100% 100%,73.8% 100%);animation:ink-reveal linear both;animation-timeline:--ink-scene;animation-range:cover 100svh cover calc(100svh + var(--reveal-distance))}
      .cut .ink-title{position:absolute;top:29%;left:0;padding:0 0 0 6%;animation:title-yields linear both;animation-timeline:--ink-scene;animation-range:cover 100svh cover calc(100svh + var(--reveal-distance))}
      .cut .ruling{display:block;position:absolute;inset:0;width:100%;height:100%;stroke:#2377ad;stroke-opacity:.24;stroke-width:2;fill:none}
      .cut .ruling .margin-line{stroke:#ef4a4e;stroke-opacity:.45}
    }
  }
  @keyframes ink-reveal {
    0%,9%{clip-path:polygon(50.6% 0,100% 0,100% 100%,73.8% 100%)}
    24%{clip-path:polygon(48% 0,100% 0,100% 100%,71.4% 100%)}
    55%{clip-path:polygon(21% 0,100% 0,100% 100%,44.2% 100%)}
    100%{clip-path:polygon(-24% 0,100% 0,100% 100%,0% 100%)}
  }
  @keyframes title-yields {
    0%,14%{opacity:1;transform:translateX(0)}
    48%{opacity:0;transform:translateX(-9%)}
    100%{opacity:0;transform:translateX(-16%)}
  }
  @media (max-width:740px) {
    .projector{padding:8px 0 0}
    .frame{width:100%}
    .paper{grid-template-columns:minmax(0,1fr);min-height:0}
    .ink-title{grid-area:1 / 1;padding:7% 6%}
    h1{font-size:clamp(2.85rem,15.8cqw,6.7rem)}
    h1 span{display:inline;margin-inline-start:.12em}
    .picture-window{grid-area:2 / 1}
    @supports (animation-timeline: view()) and (animation-range: contain) {
      @media (prefers-reduced-motion:no-preference) and (min-height:560px) {
        .entrance.cut{--stage-height:min(100svh, calc(88.25vw + 66px));height:calc(var(--stage-height) + 190px);--reveal-distance:160px}
        .cut .projector{height:var(--stage-height);align-content:start;padding:11px 0 0}
        .cut .frame{width:min(100%,calc((100svh - 66px) / .8825))}
        .cut .paper{aspect-ratio:auto;padding-top:32%;min-height:0}
        .cut .picture-window{position:relative;inset:auto}
        .cut .ink-title{top:0;padding:5.5% 5% 0;animation:none}
        .cut .ruling{top:32cqw;height:auto;aspect-ratio:16 / 9}
      }
    }
  }
</style>
