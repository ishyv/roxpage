<script lang="ts">
	import { onMount } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { browser } from '$app/environment';
	import { get } from 'svelte/store';
	import '../tufte.css';
	import '../app.css';
	import '$lib/features/studio/studio.css';
	import favicon from '$lib/assets/favicon.jpeg';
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
	import LightSweep from "$lib/decor/LightSweep.svelte";
	import { uiState } from "$lib/comp/rox-page/ui-state.svelte";
	import { hydrateBrushCursorPref } from "$lib/comp/rox-page/ui-state.svelte";
	import Toast from "$lib/comp/ui/Toast.svelte";
	import SkipLink from "$lib/comp/ui/SkipLink.svelte";
	import KeyboardHelp from "$lib/comp/ui/KeyboardHelp.svelte";
	import OfflineIndicator from "$lib/comp/ui/OfflineIndicator.svelte";
	import ContextMenu from "$lib/comp/ui/ContextMenu.svelte";
	import {
		contextMenuState,
		openContextMenu,
		closeContextMenu,
		shouldUseNativeContextMenu
	} from '$lib/utils/context-menu';
	import { getDefaultMenuItems } from '$lib/comp/ui/context-menu-items';
	import { DEFAULT_PAGE_META, SITE_URL, toAbsoluteUrl, type PageMeta } from '$lib/seo/meta';

	// Royal Decree announcements
	import RoyalDecree from '$lib/comp/rox-page/RoyalDecree.svelte';
	import RoyalDecreeBanner from '$lib/comp/rox-page/RoyalDecreeBanner.svelte';
	import { announcementStore, hydrateAnnouncement, setupAnnouncementPolling } from '$lib/announcements/active.svelte';
	import type { Announcement } from '$lib/server/announcements-types';

	let { children } = $props();

	if (browser) {
		hydrateThemeFromCache();
	}

	// Hydrate announcement store from SSR data
	$effect(() => {
		const ssrAnnouncement =
			(page.data as { activeAnnouncement?: Announcement | null })?.activeAnnouncement ?? null;
		if (ssrAnnouncement) {
			hydrateAnnouncement(ssrAnnouncement);
		}
	});

	// Route guard: admin pages should be clean (no decorative overlays)
	const isAdminRoute = $derived(() => page.url.pathname.startsWith('/admin'));
	const pageMeta = $derived.by(() => {
		const routeMeta = (page.data as { meta?: Partial<PageMeta> } | undefined)?.meta ?? {};
		const merged: PageMeta = { ...DEFAULT_PAGE_META, ...routeMeta };
		const origin = SITE_URL;
		const ogUrlInput = routeMeta.ogUrl ?? page.url.pathname;

		return {
			...merged,
			ogType: merged.ogType ?? 'website',
			twitterCard: merged.twitterCard ?? 'summary_large_image',
			ogImage: toAbsoluteUrl(merged.ogImage, origin),
			ogUrl: toAbsoluteUrl(ogUrlInput, origin)
		};
	});

	// Deferred decorative components state
	let openingVisible = $state(true);
	const studioRoute = $derived(
		page.url.pathname === '/' ||
			page.url.pathname.startsWith('/work/') ||
			['/gallery', '/lore', '/links', '/schedule'].includes(page.url.pathname)
	);
	const clearFolio = $derived(['/gallery', '/lore', '/links', '/schedule'].includes(page.url.pathname));
	const clearOpening = $derived(page.url.pathname === '/archive' && openingVisible);

	$effect(() => {
		if (page.url.pathname !== '/archive') return;
		openingVisible = true;
		const hero = document.getElementById('hero');
		if (!hero || typeof IntersectionObserver === 'undefined') return;
		const observer = new IntersectionObserver(([entry]) => {
			openingVisible = entry.isIntersecting;
		});
		observer.observe(hero);
		return () => observer.disconnect();
	});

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

	onMount(() => {
		registerServiceWorker();
		setupScrollManager();
		hydrateBrushCursorPref();

		// Start announcement polling (all routes except admin)
		const stopAnnouncementPolling = isAdminRoute() ? null : setupAnnouncementPolling();

		// Context menu: right-click opens custom menu on non-admin, non-form targets
		function handleContextMenu(e: MouseEvent) {
			if (isAdminRoute() || studioRoute) return;
			if (shouldUseNativeContextMenu(e.target)) return;
			e.preventDefault();
			openContextMenu({ x: e.clientX, y: e.clientY, items: getDefaultMenuItems() });
		}
		function getKeyboardMenuPosition(target: EventTarget | null): { x: number; y: number } {
			if (target instanceof Element) {
				const rect = target.getBoundingClientRect();
				if (rect.width > 0 && rect.height > 0) {
					return {
						x: Math.round(rect.left + Math.min(rect.width / 2, 28)),
						y: Math.round(rect.top + Math.min(rect.height / 2, 20))
					};
				}
			}

			return {
				x: Math.round(window.innerWidth / 2),
				y: Math.round(window.innerHeight / 2)
			};
		}
		function handleContextMenuToggleKeydown(e: KeyboardEvent) {
			if (e.key !== 'F10' || e.ctrlKey || e.metaKey || e.altKey) return;
			if (isAdminRoute()) return;
			if (shouldUseNativeContextMenu(e.target)) return;

			e.preventDefault();
			if (get(contextMenuState).open) {
				closeContextMenu();
				return;
			}

			const { x, y } = getKeyboardMenuPosition(e.target);
			openContextMenu({ x, y, items: getDefaultMenuItems() });
		}
		window.addEventListener('contextmenu', handleContextMenu);
		window.addEventListener('keydown', handleContextMenuToggleKeydown);
		
		// Load atmosphere configuration from server and apply
		fetch('/api/atmosphere')
			.then((res) => res.ok ? res.json() : null)
			.then((config) => { if (config) atmosphereRuntime.replaceConfig(config); })
			.catch((error) => console.warn('Failed to load atmosphere config, using defaults:', error));
		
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
				stopAnnouncementPolling?.();
				window.removeEventListener('contextmenu', handleContextMenu);
				window.removeEventListener('keydown', handleContextMenuToggleKeydown);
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
			stopAnnouncementPolling?.();
			window.removeEventListener('contextmenu', handleContextMenu);
			window.removeEventListener('keydown', handleContextMenuToggleKeydown);
		};
	});

	// Close context menu on route change and coordinate accessible View Transitions
	onNavigate((navigation) => {
		closeContextMenu();
		if (!browser) return;
		if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		const fromPath = navigation.from?.url.pathname;
		const toPath = navigation.to?.url.pathname;
		const isScheduleCrossfade =
			(fromPath === '/' && toPath === '/schedule') ||
			(fromPath === '/schedule' && toPath === '/');

		if (isScheduleCrossfade) {
			document.documentElement.dataset.skipReveal = '1';
		}

		return new Promise((resolve) => {
			const transition = document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});

			transition.finished.finally(() => {
				if (isScheduleCrossfade) {
					delete document.documentElement.dataset.skipReveal;
				}
				// Route focus on work plate drill-down so keyboard/screen-reader users land in context
				if (toPath?.startsWith('/work/')) {
					const heading = document.querySelector<HTMLElement>('[data-plate-heading]');
					heading?.focus({ preventScroll: true });
				}
			});
		});
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<meta property="og:type" content={pageMeta.ogType} />
	<meta property="og:title" content={pageMeta.title} />
	<meta property="og:description" content={pageMeta.description} />
	<meta property="og:image" content={pageMeta.ogImage} />
	<meta property="og:url" content={pageMeta.ogUrl} />
	{#if !isAdminRoute()}<link rel="canonical" href={pageMeta.ogUrl} />{/if}
	<meta name="twitter:card" content={pageMeta.twitterCard} />
	<meta name="twitter:title" content={pageMeta.title} />
	<meta name="twitter:description" content={pageMeta.description} />
	<meta name="twitter:image" content={pageMeta.ogImage} />
</svelte:head>

<SkipLink targetId="main-content" />

<div class="app-shell">
	{#if !isAdminRoute() && !studioRoute}
		<!-- Scroll progress indicator -->
		<ScrollProgressBar />

		{#if showBackgroundAtmosphere && !clearOpening}
			<BackgroundAtmosphere />
		{/if}
		{#if !clearOpening && !clearFolio}
			<LightSweep intensity="medium" warmth="warm" durationMs={14000} />
		{/if}
		{#if showToolRack && !clearOpening}
			<ToolRack />
		{/if}
		{#if !clearOpening && !clearFolio}
			<PaperGrainOverlay opacity={0.25} />
		{/if}
		{#if showPageTurnOverlay}
			<PageTurnOverlay />
		{/if}

		<!-- Primary navigation rail (handles all pages internally) -->
		<IndexTabsRail />

		{#if showPaintDrops && !clearOpening}
			<PaintDrops />
		{/if}
		{#if showCursorTool && !clearOpening}
			<CursorTool />
		{/if}

		<BrushCursor enabled={uiState.brushCursorEnabled} />
	{/if}

	{#if !isAdminRoute() && announcementStore.announcement}
		<RoyalDecreeBanner announcement={announcementStore.announcement} />
	{/if}

	<div id="main-content" class="main-content" class:workroom-shell={studioRoute} class:has-decree={!isAdminRoute() && announcementStore.announcement}>
		<div class="main-content-inner">
			{@render children?.()}
		</div>
		{#if !isAdminRoute() && announcementStore.announcement}
			<div class="decree-sidebar-slot">
				<RoyalDecree announcement={announcementStore.announcement} />
			</div>
		{/if}
	</div>
	
	<!-- Context menu (shared, always mounted) -->
	<ContextMenu />
	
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

	/* ── Embedded Decree Sidebar Layout ── */
	.main-content.has-decree {
		display: flex;
		align-items: flex-start;
		max-width: calc(1400px + 280px + 1.5rem);
		margin: 0 auto;
		gap: 1.5rem;
	}

	.main-content-inner {
		flex: 1;
		min-width: 0;
	}

	.decree-sidebar-slot {
		flex-shrink: 0;
		width: 280px;
	}

	/* Hide sidebar on mobile/tablet — banner shows instead */
	@media (max-width: 1023px) {
		.main-content.has-decree {
			display: block;
			max-width: none;
		}

		.decree-sidebar-slot {
			display: none;
		}
	}

	.workroom-shell, .workroom-shell .main-content-inner { max-width:none; padding:0; margin:0; }
</style>
