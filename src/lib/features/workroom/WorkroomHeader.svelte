<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { setupTwitchStatusPolling, twitchStatusStore } from '$lib/twitch/liveStatus.svelte';

	const live = $derived(twitchStatusStore.status?.isLive === true);
	const pathname = $derived(page.url.pathname);

	onMount(() => setupTwitchStatusPolling());
</script>

<header class="studio-bar">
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
	.studio-bar {
		background: rgba(13, 19, 31, 0.94);
		border-bottom: 1px solid rgba(235, 189, 107, 0.16);
		position: relative;
		z-index: 20;
	}

	.bar-inner {
		width: min(100%, 1520px);
		margin-inline: auto;
		padding: 8px clamp(14px, 4.2vw, 68px);
		min-height: 60px;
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
		font-size: 0.95rem;
		color: var(--rox-margin);
		transform: rotate(-8deg);
	}

	.name {
		font-family: var(--rox-font-display);
		font-size: clamp(1.12rem, 2vw, 1.42rem);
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
		gap: clamp(10px, 2.3vw, 32px);
		font-size: clamp(0.78rem, 1.1vw, 0.9rem);
	}

	nav a {
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		gap: 0.42rem;
		white-space: nowrap;
		color: var(--rox-ivory-muted);
		transition: color 150ms ease, border-color 150ms ease, background-color 150ms ease;
	}

	nav a:hover,
	nav a[aria-current] {
		color: var(--rox-ivory-text);
		text-decoration: underline;
		text-underline-offset: 0.28em;
		text-decoration-color: var(--rox-lamp);
	}

	.on-air {
		padding: 0 0.72rem;
		min-height: 38px;
		margin-block: 3px;
		border: 1px solid rgba(235, 189, 107, 0.42);
		background: rgba(235, 189, 107, 0.08);
		color: var(--rox-lamp-bright) !important;
		font-weight: 600;
		text-decoration: none !important;
	}

	.on-air:hover {
		background: rgba(235, 189, 107, 0.16);
		border-color: var(--rox-lamp);
	}

	.lamp-dot {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		border: 1.5px solid var(--rox-lamp);
		background: transparent;
	}

	.on-air.live {
		border-color: #ff8e66;
		background: rgba(255, 137, 95, 0.14);
		color: #ffe6db !important;
	}

	.on-air.live .lamp-dot {
		background: #ff895f;
		border-color: #ff895f;
		box-shadow: 0 0 8px rgba(255, 137, 95, 0.75);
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
			font-size: 0.77rem;
		}
		.on-air {
			padding-inline: 0.52rem;
		}
	}
</style>
