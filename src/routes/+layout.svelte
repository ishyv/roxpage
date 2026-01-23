<script>
	import { onMount } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import { browser } from '$app/environment';
	import '../tufte.css';
	import '../app.css';
	import favicon from '$lib/assets/rox_icon.jpeg';
	import BrushCursor from '$lib/decor/BrushCursor.svelte';
	import { registerServiceWorker } from '$lib/utils/sw-registration';

	let { children } = $props();

	onMount(() => {
		registerServiceWorker();
	});

	// Global view transitions navigation wrapper
	onNavigate((navigation) => {
		if (!browser) return;
		if (!document.startViewTransition) return;
		
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				await navigation.complete;
				resolve();
			});
		});
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<BrushCursor />

{@render children?.()}
