<script lang="ts">
 import { onMount } from 'svelte';
 import { page } from '$app/state';
 import { setupTwitchStatusPolling,twitchStatusStore } from '$lib/twitch/liveStatus.svelte';
 const live=$derived(twitchStatusStore.status?.isLive===true);
 onMount(()=>setupTwitchStatusPolling());
</script>

<header class="room-bar">
 <a href="/" class="wordmark" aria-label="RoxxanneXP home">Roxxanne<span>XP</span></a>
 <nav aria-label="Main">
  <a href="/#works" aria-current={page.url.pathname.startsWith('/work/')?'location':undefined}>Work</a>
  <a href="/schedule">Schedule</a>
  <a class="on-air" href="https://www.twitch.tv/roxxannexp"><span class={{ live }} aria-hidden="true"></span>{live?'Live now':'Watch Rox'}</a>
 </nav>
</header>

<style>
 .room-bar { width:min(100%,1600px); margin-inline:auto; padding:14px clamp(18px,4.1vw,66px); display:flex; align-items:center; justify-content:space-between; gap:.65rem; min-height:62px; border-bottom:1px solid #c3d1d032; }
 .room-bar a { color:inherit; text-shadow:none; background:none; text-decoration:none; }
 .wordmark { font-size:clamp(.85rem,2vw,1.2rem); font-weight:900; letter-spacing:-.07em; white-space:nowrap; }
 .wordmark span { color:#ffcc67; margin-left:.065em; }
 nav { display:flex; align-items:center; gap:clamp(14px,2.8vw,44px); font-size:clamp(.72rem,1.2vw,.92rem); }
 nav a{min-height:44px;display:inline-flex;align-items:center;gap:.46rem;white-space:nowrap;}
 nav a:hover,.room-bar a:focus-visible { text-decoration:underline;text-underline-offset:.25em; }
 .on-air {font-weight:750;color:#ffdc91!important}
 .on-air span { width:7px;height:7px;border:1px solid #ffce74;border-radius:50%; }
 .on-air span.live {background:#ff895f;border-color:#ff895f;}
 @media(max-width:380px){nav{gap:10px}.room-bar{padding-inline:14px}}
</style>