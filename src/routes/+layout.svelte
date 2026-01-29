<script lang="ts">
	import { onMount } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { browser } from '$app/environment';
	import '../tufte.css';
	import '../app.css';
	import favicon from '$lib/assets/rox_icon.jpeg';
	import BrushCursor from '$lib/decor/BrushCursor.svelte';
	import { registerServiceWorker } from '$lib/utils/sw-registration';
	import { deferUntilIdle } from "$lib/utils/defer";
	import { createVisibilityPause } from "$lib/utils/visibility-pause";
	import { setupScrollManager } from '$lib/ux/scroll/scroll-manager';
	import { hydrateThemeFromCache, startThemePolling } from '$lib/theme/apply-theme';
	import { atmosphereRuntime } from '$lib/atmosphere/runtime.svelte';

	// Navigation components
	import IndexTabsRail from "$lib/comp/rox-page/assets/IndexTabsRail.svelte";
	import ScrollProgressBar from "$lib/nav/ScrollProgressBar.svelte";

	// Decorative components from RoxPage
	import PaperGrainOverlay from "$lib/comp/rox-page/assets/PaperGrainOverlay.svelte";
	import BackgroundAtmosphere from "$lib/comp/rox-page/assets/BackgroundAtmosphere.svelte";
	import PageTurnOverlay from "$lib/comp/rox-page/assets/PageTurnOverlay.svelte";
	import { PaintDrops, CursorTool } from "$lib/effects";
	import ToolRack from "$lib/decor/ToolRack.svelte";
	import PaperTray from "$lib/decor/PaperTray.svelte";
	import LightSweep from "$lib/decor/LightSweep.svelte";
	import { uiState } from "$lib/comp/rox-page/ui-state.svelte";
	import Toast from "$lib/comp/ui/Toast.svelte";
	import SkipLink from "$lib/comp/ui/SkipLink.svelte";
	import KeyboardHelp from "$lib/comp/ui/KeyboardHelp.svelte";
	import OfflineIndicator from "$lib/comp/ui/OfflineIndicator.svelte";

	let { children } = $props();

	if (browser) {
		hydrateThemeFromCache();
	}

	// Route guard: admin pages should be clean (no decorative overlays)
	const isAdminRoute = $derived(() => page.url.pathname.startsWith('/admin'));

	// Deferred decorative components state
	let showBackgroundAtmosphere = $state(false);
	let showPageTurnOverlay = $state(false);
	let showToolRack = $state(false);
	let showPaintDrops = $state(false);
	let showCursorTool = $state(false);

	let stopThemePolling: (() => void) | null = null;

	$effect(() => {
		if (!browser) return;
		if (isAdminRoute()) {
			stopThemePolling?.();
			stopThemePolling = null;
			return;
		}
		if (!stopThemePolling) {
			stopThemePolling = startThemePolling();
		}
	});

	onMount(async () => {
		registerServiceWorker();
		setupScrollManager();
		
		// Load atmosphere configuration from server and apply
		try {
			const res = await fetch('/api/atmosphere');
			if (res.ok) {
				const config = await res.json();
				atmosphereRuntime.replaceConfig(config);
			}
		} catch (error) {
			console.warn('Failed to load atmosphere config, using defaults:', error);
		}
		
		// Pause expensive animations when tab is hidden
		const breathingLightPause = createVisibilityPause({
			onPause: () => {
				document.documentElement.style.setProperty('--breathing-play-state', 'paused');
			},
			onResume: () => {
				document.documentElement.style.setProperty('--breathing-play-state', 'running');
			}
		});

		// Admin pages should stay clean + performant: no decorative overlays.
		if (isAdminRoute()) {
			return () => {
				breathingLightPause.destroy();
			};
		}

		// Staggered loading of decorative components to avoid startup jank
		// Priority 1: Lightweight atmospheric effects (300ms)
		deferUntilIdle(() => {
			showBackgroundAtmosphere = true;
		}, 300);

		// Priority 2: Static overlays (500ms)
		deferUntilIdle(() => {
			showPageTurnOverlay = true;
		}, 500);

		// Priority 3: Desktop-only decorations (700ms)
		deferUntilIdle(() => {
			showToolRack = true;
		}, 700);

		// Priority 4: Animation-heavy effects (after main content is ready) (1000ms)
		deferUntilIdle(() => {
			showPaintDrops = true;
			showCursorTool = true;
		}, 1000);
		
		return () => {
			breathingLightPause.destroy();
		};
	});

	// Global view transitions navigation wrapper
	onNavigate((navigation) => {
		if (!browser) return;
		if (!document.startViewTransition) return;
		
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<SkipLink targetId="main-content" />

<div class="app-shell">
	{#if !isAdminRoute()}
		<!-- Scroll progress indicator -->
		<ScrollProgressBar />

		{#if showBackgroundAtmosphere}
			<BackgroundAtmosphere />
		{/if}
		<LightSweep intensity="medium" warmth="warm" durationMs={14000} />
		{#if showToolRack}
			<ToolRack />
		{/if}
		<PaperTray bind:isExpanded={uiState.isPaperTrayExpanded} />
		<PaperGrainOverlay opacity={0.25} />
		{#if showPageTurnOverlay}
			<PageTurnOverlay />
		{/if}

		<!-- Primary navigation rail (handles all pages internally) -->
		<IndexTabsRail />

		{#if showPaintDrops}
			<PaintDrops />
		{/if}
		{#if showCursorTool}
			<CursorTool />
		{/if}

		<BrushCursor />
	{/if}

	<div id="main-content" class="main-content">
		{@render children?.()}
	</div>
	
	<!-- Toast notifications -->
	<Toast />
	
	<!-- Keyboard shortcuts help -->
	<KeyboardHelp />
	
	<!-- Online/offline indicator -->
	<OfflineIndicator />
</div>

<style>
	.app-shell {
		min-height: 100svh;
		background: var(--color-paper);
		position: relative;
	}

	/* Fallback for older Safari versions that don't support svh */
	@supports not (min-height: 100svh) {
		.app-shell {
			min-height: 100vh;
		}
	}

	@media (max-width: 768px) {
		.app-shell {
			background: transparent;
		}
	}
</style>
