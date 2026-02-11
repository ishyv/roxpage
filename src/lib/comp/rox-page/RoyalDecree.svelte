<script lang="ts">
	import { onMount } from 'svelte';
	import gsap from 'gsap';
	import { createVisibilityPause } from '$lib/utils/visibility-pause';
	import type { Announcement } from '$lib/server/announcements-types';

	interface Props {
		announcement: Announcement | null;
	}

	let { announcement }: Props = $props();

	let decreeEl: HTMLElement | undefined = $state();
	let hasAnimated = $state(false);

	onMount(() => {
		if (!decreeEl || !announcement) return;

		const prefersReducedMotion = window.matchMedia(
			'(prefers-reduced-motion: reduce)'
		).matches;

		if (prefersReducedMotion) {
			gsap.set(decreeEl, { opacity: 1 });
			hasAnimated = true;
			return;
		}

		// Unfurl entrance: scale from top with slight rotation
		gsap.fromTo(
			decreeEl,
			{
				opacity: 0,
				scaleY: 0.3,
				rotate: -1.5,
				transformOrigin: 'top center'
			},
			{
				opacity: 1,
				scaleY: 1,
				rotate: 0,
				duration: 0.7,
				ease: 'power2.out',
				onComplete: () => {
					hasAnimated = true;
				}
			}
		);

		// Pause animation when tab is hidden
		const visibilityPause = createVisibilityPause({
			onPause: () => {
				gsap.globalTimeline.pause();
			},
			onResume: () => {
				gsap.globalTimeline.resume();
			}
		});

		return () => {
			visibilityPause.destroy();
		};
	});
</script>

{#if announcement}
	<aside class="decree-sidebar no-select" bind:this={decreeEl} aria-label="Announcement">
		<!-- Inset gold border -->
		<div class="decree-inset-border" aria-hidden="true"></div>

		<!-- Top ornamental rule: line — diamond — line -->
		<div class="decree-rule" aria-hidden="true">
			<svg viewBox="0 0 160 12" class="rule-svg">
				<line x1="0" y1="6" x2="62" y2="6" stroke="currentColor" stroke-width="0.75" />
				<rect x="72" y="0" width="12" height="12" transform="rotate(45 78 6)" fill="currentColor" opacity="0.7" />
				<line x1="94" y1="6" x2="160" y2="6" stroke="currentColor" stroke-width="0.75" />
			</svg>
		</div>

		<!-- Small-caps label -->
		<p class="decree-label" aria-hidden="true">✦&ensp;Announcement&ensp;✦</p>

		<div class="decree-content force-select">
			<h3 class="decree-title font-serif">{announcement.title}</h3>

			<div class="decree-divider" aria-hidden="true"></div>

			<p class="decree-body font-serif">{announcement.body}</p>

			{#if announcement.ctaUrl && announcement.ctaLabel}
				<a
					href={announcement.ctaUrl}
					class="decree-cta"
					target="_blank"
					rel="noopener noreferrer"
				>
					{announcement.ctaLabel}
				</a>
			{/if}
		</div>

		<!-- Bottom ornamental rule -->
		<div class="decree-rule decree-rule-bottom" aria-hidden="true">
			<svg viewBox="0 0 160 12" class="rule-svg">
				<line x1="0" y1="6" x2="62" y2="6" stroke="currentColor" stroke-width="0.75" />
				<rect x="72" y="0" width="12" height="12" transform="rotate(45 78 6)" fill="currentColor" opacity="0.7" />
				<line x1="94" y1="6" x2="160" y2="6" stroke="currentColor" stroke-width="0.75" />
			</svg>
		</div>
	</aside>
{/if}

<style>
	.decree-sidebar {
		position: sticky;
		top: 2rem;
		padding: 1.5rem 1.25rem;
		background: var(--color-decree-paper);
		box-shadow: var(--shadow-decree);
		opacity: 0;
		will-change: transform, opacity;
	}

	/* Parchment noise texture */
	.decree-sidebar::after {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: 0.07;
		background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
		background-repeat: repeat;
		z-index: 0;
	}

	/* Inset gold/brass border — positioned inside the panel edge */
	.decree-inset-border {
		position: absolute;
		inset: 4px;
		border: 1px solid var(--color-decree-gold);
		opacity: 0.45;
		pointer-events: none;
		z-index: 1;
	}

	/* Ornamental rule with centered diamond */
	.decree-rule {
		text-align: center;
		color: var(--color-decree-gold);
		margin-bottom: 0.625rem;
		position: relative;
		z-index: 1;
	}

	.decree-rule-bottom {
		margin-bottom: 0;
		margin-top: 0.625rem;
	}

	.rule-svg {
		width: 100px;
		height: 12px;
	}

	/* Small-caps label */
	.decree-label {
		text-align: center;
		font-family: var(--font-family-sans);
		font-size: 0.6rem;
		font-weight: 600;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--color-decree-gold);
		margin: 0 0 0.75rem;
		position: relative;
		z-index: 1;
	}

	.decree-content {
		text-align: center;
		position: relative;
		z-index: 1;
	}

	.decree-title {
		font-size: 1.1rem;
		font-weight: 500;
		color: var(--color-decree-ink);
		margin: 0 0 0.375rem;
		line-height: 1.35;
		letter-spacing: 0.03em;
	}

	.decree-divider {
		width: 36px;
		height: 1px;
		background: var(--color-decree-gold);
		margin: 0.5rem auto;
		opacity: 0.5;
	}

	.decree-body {
		font-size: 0.875rem;
		color: var(--color-decree-ink-muted);
		line-height: 1.6;
		margin: 0.5rem 0 0;
	}

	.decree-cta {
		display: inline-block;
		margin-top: 0.875rem;
		padding: 0.35rem 1.1rem;
		font-family: var(--font-family-sans);
		font-size: 0.65rem;
		font-weight: 600;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		text-decoration: none;
		color: var(--color-decree-ink);
		background: transparent;
		border-top: 1px solid var(--color-decree-gold);
		border-bottom: 1px solid var(--color-decree-gold);
		transition:
			background var(--transition-smooth),
			color var(--transition-smooth);
	}

	.decree-cta:hover {
		background: var(--color-decree-gold-soft);
	}

	.decree-cta:focus-visible {
		outline: 2px solid var(--color-decree-gold);
		outline-offset: 2px;
	}
</style>
