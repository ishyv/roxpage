<script>
	import '../tufte.css';
	import '../app.css';
	import favicon from '$lib/assets/rox_icon.jpeg';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children?.()}
