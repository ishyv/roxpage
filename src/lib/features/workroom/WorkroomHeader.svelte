<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { setupTwitchStatusPolling, twitchStatusStore } from '$lib/twitch/liveStatus.svelte';

	let { overlay = false }: { overlay?: boolean } = $props();

	const live = $derived(twitchStatusStore.status?.isLive === true);
	const pathname = $derived(page.url.pathname);

	onMount(() => setupTwitchStatusPolling());
</script>

<header class={['studio-bar', { overlay }]}>
	<div class="bar-inner">
		<a href="/" class="wordmark" aria-label="RoxxanneXP home">
			<span class="hairpin" aria-hidden="true">×</span>
			<span class="name">Roxxanne<em>XP</em></span>
		</a>

		<nav aria-label="Main">
			<a
				href="/#works"
				aria-current={pathname.startsWith('/work/') ? 'location' : undefined}
			>Work</a>
			<a
				href="/schedule"
				aria-current={pathname === '/schedule' ? 'page' : undefined}
			>Schedule</a>
			<a
				href="/lore"
				class="desktop-link"
				aria-current={pathname === '/lore' ? 'page' : undefined}
			>Lore</a>
			<a
				href="/links"
				class="desktop-link"
				aria-current={pathname === '/links' ? 'page' : undefined}
			>Links</a>
			<a class={['on-air', { live }]} href="https://www.twitch.tv/roxxannexp">
				<span class="lamp-dot" aria-hidden="true"></span>
				{live ? 'Live now' : 'Watch Rox'}
			</a>
		</nav>
	</div>
</header>

<style>
	/*
	 * Weightless Corner Chrome:
	 * Zero full-width horizontal divider border—floats effortlessly in the obsidian top margin.
	 */
	.studio-bar {
		position: relative;
		z-index: 30;
		background: transparent;
	}

	.studio-bar.overlay {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		background: linear-gradient(180deg, rgba(7, 10, 18, 0.72) 0%, rgba(7, 10, 18, 0) 100%);
	}

	.bar-inner {
		width: min(100%, 1600px);
		margin-inline: auto;
		padding: 12px clamp(16px, 4.4vw, 72px);
		min-height: 64px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.wordmark {
		display: inline-flex;
		align-items: center;
		gap: 0.42rem;
		min-height: 44px;
		white-space: nowrap;
		color: var(--rox-ivory-text);
	}

	.hairpin {
		display: inline-block;
		font-family: var(--rox-font-sans);
		font-weight: 700;
		font-size: 0.92rem;
		color: var(--rox-margin);
		transform: rotate(-10deg);
	}

	.name {
		font-family: var(--rox-font-display);
		font-size: clamp(1.15rem, 1.9vw, 1.42rem);
		letter-spacing: -0.035em;
		line-height: 1;
	}

	.name em {
		font-style: italic;
		color: var(--rox-lamp);
		margin-left: 0.08em;
	}

	nav {
		display: flex;
		align-items: center;
		gap: clamp(10px, 2.4vw, 34px);
		font-size: clamp(0.78rem, 1.05vw, 0.88rem);
	}

	nav a {
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		gap: 0.42rem;
		white-space: nowrap;
		color: rgba(246, 238, 224, 0.78);
		transition: color 160ms ease, border-color 160ms ease, background-color 160ms ease;
	}

	nav a:hover,
	nav a[aria-current] {
		color: var(--rox-ivory-text);
		text-decoration: underline;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--rox-lamp);
	}

	.on-air {
		padding: 0 0.78rem;
		min-height: 36px;
		margin-block: 4px;
		border: 1px solid rgba(240, 190, 103, 0.36);
		background: rgba(13, 19, 33, 0.55);
		backdrop-filter: blur(8px);
		color: var(--rox-lamp-bright) !important;
		font-weight: 600;
		text-decoration: none !important;
	}

	.on-air:hover {
		background: rgba(240, 190, 103, 0.16);
		border-color: var(--rox-lamp);
	}

	.lamp-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--rox-lamp);
		box-shadow: 0 0 8px rgba(240, 190, 103, 0.72);
	}

	.on-air.live {
		border-color: #ff8e66;
		background: rgba(255, 137, 95, 0.16);
		color: #ffe6db !important;
	}

	.on-air.live .lamp-dot {
		background: #ff895f;
		box-shadow: 0 0 10px rgba(255, 137, 95, 0.85);
	}

	@media (max-width: 680px) {
		.desktop-link {
			display: none;
		}
	}

	@media (max-width: 390px) {
		.bar-inner {
			padding-inline: 12px;
			gap: 0.45rem;
		}
		nav {
			gap: 9px;
			font-size: 0.76rem;
		}
		.on-air {
			padding-inline: 0.52rem;
		}
	}
</style>
