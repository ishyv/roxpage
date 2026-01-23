<script>
	import '../tufte.css';
	import '../app.css';
	import favicon from '$lib/assets/rox_icon.jpeg';
	import BrushCursor from '$lib/decor/BrushCursor.svelte';
	import { setupViewTransitions } from '$lib/ux/view-transitions';
	import { setupScrollManager } from '$lib/ux/scroll/scroll-manager';

	// Initialize view transitions and scroll manager
	setupViewTransitions();
	setupScrollManager();

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<BrushCursor />

{@render children?.()}
