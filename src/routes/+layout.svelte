<script>
	import '../tufte.css';
	import '../app.css';
	import favicon from '$lib/assets/rox_icon.jpeg';
	import BrushCursor from '$lib/decor/BrushCursor.svelte';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<BrushCursor />

{@render children?.()}
