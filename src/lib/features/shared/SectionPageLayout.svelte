<script lang="ts">
	import { goto } from '$app/navigation';
	import type { Snippet } from 'svelte';
	import WorkroomHeader from '$lib/features/workroom/WorkroomHeader.svelte';
	import StudioFooter from '$lib/features/studio/StudioFooter.svelte';

	interface Props {
		title: string;
		sectionId: string;
		viewTransitionName?: string;
		description?: string;
		subtitle?: string;
		children: Snippet;
		class?: string;
	}

	let {
		title,
		sectionId,
		viewTransitionName,
		description = '',
		subtitle = '',
		children,
		class: className = ''
	}: Props = $props();

	function returnHome(event: MouseEvent) {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
			return;
		event.preventDefault();
		void goto('/', { state: { restoreScroll: true } });
	}
</script>

<svelte:head>
	<title>{title} · RoxxanneXP</title>
	{#if description}<meta name="description" content={description} />{/if}
</svelte:head>

<div class="rox-studio section-page {className}">
	<WorkroomHeader overlay />

	<header class="folio-heading">
		<div class="masthead-atmosphere" aria-hidden="true">
			<img
				src="/rox_page_assets/workroom/studio-chiaroscuro-1600.webp"
				alt=""
				width="1600"
				height="900"
				decoding="async"
				fetchpriority="low"
			/>
		</div>

		<div class="folio-inner heading-content">
			<nav aria-label="Page navigation">
				<a href="/" onclick={returnHome} data-sveltekit-preload-code="hover">
					<span aria-hidden="true">←</span> Studio sequence
				</a>
			</nav>
			<h1>{title}<em aria-hidden="true">.</em></h1>
			{#if subtitle}<p>{subtitle}</p>{/if}
		</div>

		<div class="masthead-blade" aria-hidden="true">
			<svg viewBox="0 0 1440 98" preserveAspectRatio="none" focusable="false">
				<polygon fill="rgba(2, 4, 10, 0.65)" points="0,84 1440,10 1440,98 0,98" />
				<polygon fill="var(--rox-sheet)" points="0,90 1440,16 1440,98 0,98" />
				<line x1="0" y1="90" x2="1440" y2="16" stroke="rgba(240, 190, 103, 0.58)" stroke-width="1.5" />
			</svg>
		</div>
	</header>

	<main
		id={sectionId}
		class="ruled-surface folio-body"
		style:view-transition-name={viewTransitionName}
	>
		<div class="folio-inner page-content">
			{@render children()}
		</div>
	</main>

	<StudioFooter />
</div>

<style>
	.section-page {
		display: grid;
		grid-template-rows: auto 1fr auto;
	}

	.folio-heading {
		position: relative;
		padding-top: 64px;
		background:
			radial-gradient(56% 80% at 74% 24%, rgba(240, 190, 103, 0.14) 0%, rgba(7, 10, 18, 0) 70%),
			var(--rox-night);
		color: var(--rox-ivory-text);
		overflow: clip;
		isolation: isolate;
	}

	.masthead-atmosphere {
		position: absolute;
		inset: 0;
		z-index: 0;
		opacity: 0.34;
		mix-blend-mode: lighten;
		pointer-events: none;
	}

	.masthead-atmosphere img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: right top;
	}

	.folio-inner {
		max-width: 1400px;
		margin-inline: auto !important;
	}

	.heading-content {
		position: relative;
		z-index: 2;
		padding: clamp(18px, 3vw, 38px) clamp(18px, 5vw, 84px) clamp(20px, 3.4vw, 40px)
			calc(var(--rox-spine-offset) + clamp(16px, 3vw, 44px));
	}

	nav a {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		min-height: 44px;
		font-size: 0.88rem;
		color: var(--rox-lamp-bright);
	}

	nav a:hover {
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	h1 {
		margin: 0.06em 0 0.16em !important;
		color: var(--rox-ivory-text);
		font: 400 clamp(3.6rem, 8.2vw, 7.2rem) / 0.86 var(--rox-font-display);
		letter-spacing: -0.056em;
	}

	h1 em {
		font-style: italic;
		color: var(--rox-lamp);
	}

	p {
		margin: 0 !important;
		color: var(--rox-ivory-muted);
		line-height: 1.5;
		font-size: clamp(0.95rem, 1.25vw, 1.08rem);
		max-width: 46ch !important;
	}

	.masthead-blade {
		position: relative;
		z-index: 2;
		height: clamp(50px, 6.4vw, 88px);
		pointer-events: none;
	}

	.masthead-blade svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	.page-content {
		position: relative;
		padding: clamp(24px, 4.2vw, 56px) clamp(18px, 5vw, 84px) clamp(52px, 7vw, 96px)
			calc(var(--rox-spine-offset) + clamp(16px, 3vw, 44px));
	}

	@media (max-width: 720px) {
		.heading-content {
			padding: 14px 16px 16px calc(var(--rox-spine-offset) + 12px);
		}

		.page-content {
			padding: 22px 16px 48px calc(var(--rox-spine-offset) + 12px);
		}
	}
</style>
