<script>
	import { onMount } from 'svelte';
	import '../tufte.css';
	import '../app.css';
	import favicon from '$lib/assets/rox_icon.jpeg';
	import BrushCursor from '$lib/decor/BrushCursor.svelte';
	import { registerServiceWorker } from '$lib/utils/sw-registration';

	let { children } = $props();

	onMount(() => {
		registerServiceWorker();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<BrushCursor />

{@render children?.()}
