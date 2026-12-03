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
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		void goto('/', { state: { restoreScroll: true } });
	}
</script>

<svelte:head>
	<title>{title} · RoxxanneXP</title>
	{#if description}<meta name="description" content={description} />{/if}
</svelte:head>

<div class="rox-studio section-page {className}">
	<WorkroomHeader />

	<header class="folio-heading">
		<div class="folio-inner heading-content">
			<nav aria-label="Page navigation">
				<a href="/" onclick={returnHome} data-sveltekit-preload-code="hover">
					<span aria-hidden="true">←</span> Studio sequence
				</a>
			</nav>
			<h1>{title}<em aria-hidden="true">.</em></h1>
			{#if subtitle}<p>{subtitle}</p>{/if}
		</div>

		<div class="masthead-bevel" aria-hidden="true">
			<svg viewBox="0 0 1440 76" preserveAspectRatio="none" focusable="false">
				<polygon fill="rgba(5, 8, 15, 0.45)" points="0,62 940,8 1440,54 1440,76 0,76" />
				<polygon fill="var(--rox-sheet)" points="0,66 946,12 1440,58 1440,76 0,76" />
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
		grid-template-rows: auto auto 1fr auto;
	}

	.folio-heading {
		position: relative;
		background:
			radial-gradient(60% 85% at 22% 25%, rgba(235, 189, 107, 0.14) 0%, rgba(13, 19, 31, 0) 72%),
			linear-gradient(180deg, #0b101b 0%, var(--rox-night) 100%);
		color: var(--rox-ivory-text);
		overflow: clip;
	}

	.folio-inner {
		max-width: 1360px;
		margin-inline: auto !important;
	}

	.heading-content {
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
		margin: 0.08em 0 0.18em !important;
		color: var(--rox-ivory-text);
		font: 400 clamp(3.3rem, 7.6vw, 6.6rem) / 0.88 var(--rox-font-display);
		letter-spacing: -0.052em;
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

	.masthead-bevel {
		height: clamp(42px, 5.4vw, 72px);
		pointer-events: none;
	}

	.masthead-bevel svg {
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
			padding: 16px 16px 18px calc(var(--rox-spine-offset) + 12px);
		}

		.page-content {
			padding: 22px 16px 48px calc(var(--rox-spine-offset) + 12px);
		}
	}
</style>
