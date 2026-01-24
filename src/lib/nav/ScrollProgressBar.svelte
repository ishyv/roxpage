<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { scrollProgressState, initScrollProgress, destroyScrollProgress } from './scrollProgress.svelte';

	onMount(() => {
		initScrollProgress();
	});

	onDestroy(() => {
		// Don't destroy as it may be used by other components
		// Only destroy on full page unload
	});
</script>

<div class="scroll-progress-container" aria-hidden="true">
	<div 
		class="scroll-progress-bar" 
		style="width: {scrollProgressState.progress}%"
	></div>
</div>

<style>
	.scroll-progress-container {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 2px;
		background: transparent;
		z-index: 1000;
		pointer-events: none;
	}

	.scroll-progress-bar {
		height: 100%;
		background: linear-gradient(
			90deg,
			var(--color-accent-coral, #e68a7c) 0%,
			var(--color-accent-pink, #d4a5a5) 100%
		);
		box-shadow: 0 0 4px var(--color-accent-coral, #e68a7c);
		transition: width 0.1s linear;
	}

	/* Subtle glow effect */
	.scroll-progress-bar::after {
		content: '';
		position: absolute;
		right: 0;
		top: 0;
		width: 20px;
		height: 100%;
		background: linear-gradient(
			90deg,
			transparent,
			var(--color-accent-pink, #d4a5a5)
		);
		opacity: 0.6;
	}

	@media (prefers-reduced-motion: reduce) {
		.scroll-progress-bar {
			transition: none;
		}
	}
</style>
