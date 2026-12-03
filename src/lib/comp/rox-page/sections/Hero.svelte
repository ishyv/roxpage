<script lang="ts">
	import { onMount } from 'svelte';
	import { env } from '$env/dynamic/public';
	import HeroLivePreview from './HeroLivePreview.svelte';
	import { setupTwitchStatusPolling, twitchStatusStore } from '$lib/twitch/liveStatus.svelte';

	const portraits = [
		{ src: '/rox_page_assets/portrait_1.webp', width: 497, height: 502, alt: 'Side-profile sketch with blue construction lines' },
		{ src: '/rox_page_assets/portrait_2.webp', width: 1536, height: 2048, alt: 'Ink sketch of a smiling character with a hand under her chin' },
		{ src: '/rox_page_assets/portrait_3.webp', width: 455, height: 549, alt: 'Seated character sketch with blue eyes' }
	];

	let index = $state(0);
	let interactive = $state(false);
	let portrait = $derived(portraits[index]);
	let isLive = $derived(twitchStatusStore.status?.isLive === true);
	let channel = $derived(twitchStatusStore.status?.channel || env.PUBLIC_TWITCH_CHANNEL || 'roxxannexp');

	onMount(() => {
		interactive = true;
		return setupTwitchStatusPolling();
	});
</script>

<section id="hero" class="opening" aria-labelledby="rox-name">
	<div class="stage">
		<header class="index">
			<span>RoxxanneXP</span>
			<span>VTuber / Artist</span>
		</header>

		<div class="intro">
			<h1 id="rox-name">Rox<span aria-hidden="true">.</span></h1>
			<p class="tagline">“Give me a million dollars.”</p>
			<p class="bio">Paper gone astray who streams to terrorize chat, play games badly, and draw BL/anime.</p>
			<div class="channels">
				<a class="watch" href={'https://www.twitch.tv/' + channel}>{isLive ? 'Watch live' : 'Watch stream'} <span aria-hidden="true">↗</span></a>
				<a class="lore" href="#lore">Read lore</a>
			</div>
			<div class="elsewhere">
				<a href="https://discord.com/invite/YJgjHhy3b2">Discord</a>
				<a href="https://www.youtube.com/@RoxxanneXP">YouTube</a>
			</div>
		</div>

		<div class="art">
			{#if isLive}
				<div class="live-window">
					<p class="live"><span aria-hidden="true"></span> Live now</p>
					<HeroLivePreview {channel} status={twitchStatusStore.status} />
				</div>
			{:else}
				<figure class="plate">
					<div class="mount">
						<img src={portrait.src} width={portrait.width} height={portrait.height} alt={portrait.alt}
							fetchpriority={index === 0 ? 'high' : 'auto'} decoding="async" />
					</div>
					<figcaption class="plate-label">
						<span aria-live="polite">Portrait 0{index + 1} / 0{portraits.length}</span>
						{#if interactive}
							<button type="button" onclick={() => (index = (index + 1) % portraits.length)}>
								Next portrait <span aria-hidden="true">→</span>
							</button>
						{/if}
					</figcaption>
				</figure>
			{/if}
		</div>
	</div>

	<div class="landing">
		<div class="landing-inner">
			<a href="/gallery">Explore the gallery <span aria-hidden="true">↗</span></a>
			<a href="#about">About Rox <span aria-hidden="true">↓</span></a>
		</div>
	</div>
</section>

<style>
	.opening {
		--ink: #151c30;
		--paper: #f0e8d8;
		--mat: #dfd2bf;
		--soft-ink: #564b49;
		--soft-paper: #b9af9c;
		--serif: ETBook, Georgia, serif;
		position: relative;
		isolation: isolate;
		padding: 0 !important; /* Override the legacy Tufte section spacing only here. */
		background: var(--ink);
		color: var(--paper);
		font-family: var(--font-family-sans, system-ui, sans-serif);
	}
	.stage {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		grid-template-areas: 'index index' 'intro art';
		align-items: center;
		gap: clamp(1.4rem, 3.3vw, 4.25rem);
		max-width: 93rem;
		margin-inline: auto;
		padding: clamp(1.25rem, 2.7vw, 3rem) clamp(1.25rem, 6vw, 7rem) clamp(2rem, 5vw, 6rem);
	}
	.index {
		grid-area: index;
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding-block: 0.4rem 0.85rem;
		border-bottom: 1px solid #b9af9c55;
		color: var(--soft-paper);
		font-size: 0.73rem;
		font-weight: 600;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}
	.intro { grid-area: intro; min-width: 0; }
	h1 {
		margin: 0 0 0.1em;
		padding: 0;
		color: var(--paper);
		font: 400 clamp(5.7rem, 14vw, 15rem)/0.77 var(--serif);
		letter-spacing: -0.085em;
	}
	h1 span { color: #92acce; margin-inline-start: 0.035em; }
	.tagline {
		margin: 0 0 0.65rem;
		width: auto;
		color: var(--paper);
		font: italic 400 clamp(1.2rem, 2.3vw, 1.9rem)/1.2 var(--serif);
	}
	.bio {
		max-width: 34ch;
		width: auto;
		margin: 0;
		color: var(--soft-paper);
		font-size: clamp(0.92rem, 1.25vw, 1.1rem);
		line-height: 1.45;
	}
	.channels, .elsewhere { display: flex; flex-wrap: wrap; align-items: center; gap: 0.2rem 1rem; }
	.channels { margin-top: clamp(0.9rem, 2.4vw, 1.9rem); }
	.elsewhere { margin-top: 0.4rem; }
	.opening a, button {
		background-image: none;
		text-shadow: none;
		text-decoration: none;
	}
	.watch, .lore, .elsewhere a, button, .landing a {
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 44px;
		font-size: 0.9rem;
	}
	.watch { padding-inline: 0.9rem; background: var(--paper); color: var(--ink); font-weight: 700; }
	.lore { color: var(--paper); text-decoration: underline; text-underline-offset: 0.25em; }
	.elsewhere a { color: var(--soft-paper); }
	.opening a:hover, button:hover { text-decoration: underline; text-underline-offset: 0.24em; }
	.opening a:focus-visible, button:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
	.watch:focus-visible { outline-color: var(--paper) !important; }

	.art { grid-area: art; min-width: 0; }
	.plate {
		margin: 0;
		max-width: none;
		width: auto;
		color: var(--ink);
		background: var(--paper);
	}
	.mount {
		position: relative;
		display: grid;
		place-items: center;
		isolation: isolate;
		min-height: 0;
		aspect-ratio: 1.22;
		overflow: clip;
		background: var(--paper);
	}
	/* An exterior plane moves behind the print without tinting or moving the artwork. */
	.mount::before {
		content: '';
		position: absolute;
		inset: 0 69% 0 0;
		z-index: -1;
		background: var(--mat);
	}
	.mount img {
		display: block;
		width: 79%;
		height: 88%;
		max-width: none;
		max-height: none;
		object-fit: contain;
		object-position: 54% 50%;
	}
	.plate-label, .landing-inner {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem;
		margin: 0;
		font-size: 0.78rem;
	}
	.plate-label {
		float: none;
		clear: none;
		max-width: none;
		flex-wrap: wrap;
		border-block-start: 1px solid #564b4933;
		min-height: 45px;
		padding-inline: clamp(0.8rem, 2vw, 1.45rem);
		color: var(--soft-ink);
	}
	button {
		border: 0;
		background: transparent;
		padding: 0;
		font: inherit;
		color: var(--ink);
		cursor: pointer;
	}
	.landing { background: var(--paper); color: var(--ink); }
	.landing-inner {
		min-height: clamp(4.4rem, 9vw, 7rem);
		max-width: 93rem;
		margin-inline: auto;
		padding: 0.65rem clamp(1.25rem, 6vw, 7rem);
	}
	.landing a { color: var(--ink); font-weight: 600; }
	.live-window { background: var(--paper); padding: 0.8rem; color: var(--ink); }
	.live {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		margin: 0 0 0.45rem;
		color: var(--ink);
		font-size: 0.8rem;
		font-weight: 700;
	}
	.live span { width: 0.55rem; aspect-ratio: 1; border-radius: 50%; background: #a12a43; }

	@media (max-width: 720px) {
		.stage { grid-template-columns: minmax(0, 1fr); grid-template-areas: 'index' 'intro' 'art'; gap: 1rem; padding-block-end: 1.3rem; }
		.index { padding-block: 0 0.55rem; }
		h1 { font-size: clamp(5.2rem, 22vw, 8.5rem); margin-top: 0.11em; }
		.mount { aspect-ratio: 1.17; }
		.mount::before { inset: 0 0 73% 0; }
	}

	@media (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: view()) {
			.mount { view-timeline-name: --rox-print; view-timeline-axis: block; }
			.mount::before {
				animation: clear-print linear both;
				animation-timeline: --rox-print;
				animation-range: contain 0% exit 35%;
			}
			@keyframes clear-print { from { transform: translateX(0); } to { transform: translateX(-100%); } }
			@media (max-width: 720px) {
				.mount::before { animation-name: clear-print-up; }
				@keyframes clear-print-up { from { transform: translateY(0); } to { transform: translateY(-100%); } }
			}
		}
	}
</style>
