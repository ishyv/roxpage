<script lang="ts">
 import { onMount } from 'svelte';
 import { parseSaved } from './workroom';
 let { slug }: {slug:string}=$props();
 let saved=$state<string[]>([]);
 let ready=$state(false);
 const key='rox-workroom-saved-v1';
 const active=$derived(saved.includes(slug));
 function read(){try{saved=parseSaved(localStorage.getItem(key))}catch{saved=[]}}
 onMount(()=>{read();ready=true;addEventListener('storage',read);return()=>removeEventListener('storage',read);});
 function toggle(){
  const list=active?saved.filter(item=>item!==slug):[slug,...saved].slice(0,80);
  saved=list;
  try{localStorage.setItem(key,JSON.stringify(list))}catch{ready=false}
 }
</script>

{#if ready}
 <button aria-pressed={active} type="button" onclick={toggle}><span aria-hidden="true">{active?'✓':'＋'}</span> {active?'Saved on this device':'Save on this device'}</button>
{/if}

<style>
 button {cursor:pointer; min-height:44px; padding:0 .85rem;background:transparent; border:1px solid currentColor; color:inherit;font:inherit; }
 button[aria-pressed=true]{border-color:#3a7b8d;color:#164a59}
 button:hover{background:#d4ddd666}
</style>