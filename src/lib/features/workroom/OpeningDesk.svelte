<script lang="ts">
	import WorkArt from './WorkArt.svelte';
	import type { Work } from './workroom';
	import { activePlate } from '$lib/features/studio/active-plate.svelte';

	let { work, hasNextMovement = false }: { work?: Work; hasNextMovement?: boolean } = $props();
</script>

<section class="opening-desk" data-studio-opening aria-labelledby="studio-lead-heading">
	<div class="lamp-stage">
		<div class="opening-copy">
			<h1 id="studio-lead-heading">
				<span>Ink on</span>
				<em>ruled paper.</em>
			</h1>
			<p class="lead-note">
				Drawings, vertical comic strips, and late-night art streams from RoxxanneXP.
			</p>
		</div>

		{#if work}
			<figure class="lit-sheet-frame">
				<a
					class="lit-sheet"
					href={'/work/' + work.slug}
					data-opening-art
					style:view-transition-name={activePlate.matches(work.slug, 'opening')
						? 'active-work-plate'
						: undefined}
					onpointerdown={() => activePlate.arm(work.slug, 'opening')}
					onclick={() => activePlate.arm(work.slug, 'opening')}
				>
					<div class="lit-sheet-paper">
						<span class="sheet-pin" aria-hidden="true">×</span>
						<div class="sheet-art">
							<WorkArt
								{work}
								priority
								sizes="(max-width: 860px) 92vw, 58vw"
							/>
						</div>
					</div>
				</a>
				<figcaption class="sheet-caption">
					<span class="caption-title">{work.title}</span>
					<a
						href={'/work/' + work.slug}
						onpointerdown={() => activePlate.arm(work.slug, 'opening')}
						onclick={() => activePlate.arm(work.slug, 'opening')}
					>
						Inspect plate <span aria-hidden="true">→</span>
					</a>
				</figcaption>
			</figure>
		{:else}
			<div class="empty-stage">
				<p>Explore Rox’s recorded speedpaints, stream schedule, and channel links below.</p>
			</div>
		{/if}

		<div class="lead-actions">
			{#if work}
				<a
					class="primary-action"
					href={'/work/' + work.slug}
					onpointerdown={() => activePlate.arm(work.slug, 'opening')}
					onclick={() => activePlate.arm(work.slug, 'opening')}
				>
					Open {work.title} <span aria-hidden="true">↗</span>
				</a>
			{/if}
			<a class="secondary-action" href={hasNextMovement ? '#studies' : '#works'}>
				{hasNextMovement ? 'Follow the sequence' : 'Browse collection'} <span aria-hidden="true">↓</span>
			</a>
		</div>
	</div>

	<!-- Angled beveled paper edge opening directly into the warm ruled study spread -->
	<div class="gutter-bevel" data-gutter-bevel aria-hidden="true">
		<div class="bevel-plane">
			<svg viewBox="0 0 1440 108" preserveAspectRatio="none" focusable="false">
				<defs>
					<linearGradient id="rox-paper-lit" x1="18%" y1="0%" x2="78%" y2="100%">
						<stop offset="0%" stop-color="#fbf6ea" />
						<stop offset="68%" stop-color="#f7f1e3" />
						<stop offset="100%" stop-color="#f7f1e3" />
					</linearGradient>
					<linearGradient id="rox-paper-fold" x1="35%" y1="0%" x2="70%" y2="100%">
						<stop offset="0%" stop-color="#ebbd6b" stop-opacity="0.62" />
						<stop offset="52%" stop-color="#d7c7ad" />
						<stop offset="100%" stop-color="#f7f1e3" />
					</linearGradient>
				</defs>
				<polygon fill="rgba(5, 8, 15, 0.52)" points="0,84 912,12 1440,68 1440,108 0,108" />
				<polygon fill="url(#rox-paper-lit)" points="0,88 918,18 1440,74 1440,108 0,108" />
				<polygon fill="url(#rox-paper-fold)" points="918,18 1440,74 902,52" />
			</svg>
		</div>
	</div>
</section>

<style>
	.opening-desk {
		position: relative;
		background:
			radial-gradient(66% 78% at 64% 26%, rgba(235, 189, 107, 0.14) 0%, rgba(13, 19, 31, 0) 72%),
			radial-gradient(48% 54% at 14% 18%, rgba(59, 150, 221, 0.08) 0%, rgba(13, 19, 31, 0) 70%),
			linear-gradient(180deg, #0b101b 0%, var(--rox-night) 76%);
		color: var(--rox-ivory-text);
		overflow: clip;
	}

	.lamp-stage {
		width: min(100%, 1520px);
		margin-inline: auto !important;
		padding: clamp(20px, 3.4vh, 42px) clamp(18px, 4.4vw, 68px) clamp(14px, 2.2vh, 28px);
		min-height: min(calc(100svh - 148px), 760px);
		display: grid;
		grid-template-columns: minmax(275px, 0.68fr) minmax(0, 1.32fr);
		grid-template-rows: 1fr auto;
		align-items: center;
		column-gap: clamp(22px, 4vw, 64px);
		row-gap: 1.25rem;
	}

	.opening-copy {
		grid-column: 1;
		grid-row: 1;
		align-self: end;
		display: grid;
		gap: clamp(14px, 2vh, 22px);
		min-width: 0;
		z-index: 2;
	}

	.lead-actions {
		grid-column: 1;
		grid-row: 2;
		align-self: start;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.65rem 1.25rem;
		padding-bottom: clamp(8px, 3vh, 36px);
	}

	.lit-sheet-frame,
	.empty-stage {
		grid-column: 2;
		grid-row: 1 / span 2;
	}

	h1 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-weight: 400;
		font-size: clamp(3.35rem, 6.9vw, 6.8rem);
		line-height: 0.86;
		letter-spacing: -0.052em;
		color: var(--rox-ivory-text);
	}

	h1 span {
		display: block;
	}

	h1 em {
		display: block;
		font-style: italic;
		color: var(--rox-lamp-bright);
		margin-top: 0.04em;
	}

	.lead-note {
		margin: 0 !important;
		max-width: 32ch !important;
		font-size: clamp(0.95rem, 1.25vw, 1.08rem);
		line-height: 1.5;
		color: var(--rox-ivory-muted);
	}

	.primary-action {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		min-height: 46px;
		padding: 0 1.05rem;
		background: var(--rox-sheet);
		color: var(--rox-ink) !important;
		font-size: 0.9rem;
		font-weight: 650;
		border-left: 3px solid var(--rox-margin);
		box-shadow: 0 10px 28px rgba(4, 8, 16, 0.38);
		transition: transform 180ms var(--rox-ease-out), background-color 180ms ease;
	}

	@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
		.primary-action:hover {
			transform: translateY(-2px);
			background: #fffaf0;
		}
	}

	.secondary-action {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 44px;
		font-size: 0.9rem;
		color: var(--rox-lamp-bright);
	}

	.secondary-action:hover {
		text-decoration: underline;
		text-underline-offset: 0.26em;
	}

	.lit-sheet-frame {
		margin: 0 !important;
		min-width: 0;
		display: grid;
		gap: 0.55rem;
	}

	.lit-sheet {
		display: block;
		filter: drop-shadow(0 24px 44px rgba(3, 6, 14, 0.62));
		transition: transform 240ms var(--rox-ease-out);
	}

	@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
		.lit-sheet:hover {
			transform: translateY(-3px);
		}
	}

	/*
	 * Illuminated Ruled Paper Mount:
	 * Warm ivory stock with Rox's left vermilion margin rule, subtle cerulean rulings,
	 * and clipped bottom-right corner relief.
	 */
	.lit-sheet-paper {
		position: relative;
		background:
			linear-gradient(
				90deg,
				transparent 0,
				transparent 22px,
				rgba(216, 67, 72, 0.72) 22px,
				rgba(216, 67, 72, 0.72) 23.5px,
				transparent 23.5px
			),
			repeating-linear-gradient(
				180deg,
				transparent 0,
				transparent 29px,
				rgba(59, 150, 221, 0.18) 29px,
				rgba(59, 150, 221, 0.18) 30px
			),
			linear-gradient(155deg, #fcf8ee 0%, var(--rox-sheet) 64%, var(--rox-sheet-shade) 100%);
		padding: clamp(10px, 1.4vw, 16px) clamp(10px, 1.4vw, 16px) clamp(10px, 1.4vw, 16px)
			clamp(30px, 2.6vw, 38px);
		clip-path: polygon(0 0, 100% 0, 100% calc(100% - 18px), calc(100% - 24px) 100%, 0 100%);
	}

	.sheet-pin {
		position: absolute;
		top: 7px;
		left: 7px;
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--rox-margin);
		opacity: 0.85;
		pointer-events: none;
	}

	.sheet-art {
		background: #eef4fa;
		overflow: hidden;
		max-height: min(62svh, 560px);
		display: grid;
		place-items: center;
		border: 1px solid rgba(21, 29, 43, 0.1);
	}

	.sheet-art :global(picture) {
		width: 100%;
		height: 100%;
		min-height: 0;
		display: grid;
		place-items: center;
	}

	.sheet-art :global(img) {
		width: 100%;
		max-height: min(62svh, 560px);
		height: auto;
		object-fit: contain;
	}

	.sheet-caption {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-inline: 2px;
		font-size: 0.83rem;
		color: var(--rox-ivory-muted);
	}

	.caption-title {
		font-weight: 600;
		color: var(--rox-ivory-text);
	}

	.sheet-caption a {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 36px;
		color: var(--rox-lamp-bright);
	}

	.sheet-caption a:hover {
		text-decoration: underline;
		text-underline-offset: 0.24em;
	}

	.empty-stage {
		padding: 2rem;
		border: 1px solid rgba(235, 189, 107, 0.24);
		background: var(--rox-night-raised);
		color: var(--rox-ivory-muted);
	}

	/* Angled Gutter Seam & Reversible Scroll-Driven Lift */
	.gutter-bevel {
		position: relative;
		height: clamp(54px, 7.5vw, 96px);
		margin-top: clamp(4px, 1vh, 14px);
		pointer-events: none;
		z-index: 3;
	}

	.bevel-plane {
		position: absolute;
		inset: 0;
		will-change: transform;
	}

	.bevel-plane svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	@supports ((animation-timeline: scroll()) and (animation-range: 0% 100%)) {
		@media (prefers-reduced-motion: no-preference) {
			.opening-desk {
				view-timeline: --rox-opening block;
			}

			.lit-sheet-frame {
				animation: sheet-settle auto linear both;
				animation-timeline: --rox-opening;
				animation-range: exit 0% exit 85%;
			}

			.bevel-plane {
				animation: bevel-rise auto linear both;
				animation-timeline: --rox-opening;
				animation-range: exit 0% exit 70%;
			}
		}
	}

	@keyframes sheet-settle {
		from {
			transform: translate3d(0, 0, 0) scale(1);
			opacity: 1;
		}
		to {
			transform: translate3d(0, -28px, 0) scale(0.975);
			opacity: 0.72;
		}
	}

	@keyframes bevel-rise {
		from {
			transform: translate3d(0, 18px, 0) scaleY(0.86);
			transform-origin: bottom center;
		}
		to {
			transform: translate3d(0, 0, 0) scaleY(1.12);
			transform-origin: bottom center;
		}
	}

	@media (max-width: 860px) {
		.lamp-stage {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto auto auto;
			align-content: start;
			min-height: 0;
			padding: 14px clamp(14px, 4vw, 28px) 6px;
			row-gap: 12px;
		}

		.opening-copy {
			grid-column: 1;
			grid-row: 1;
			gap: 6px;
		}

		.lit-sheet-frame,
		.empty-stage {
			grid-column: 1;
			grid-row: 2;
		}

		.lead-actions {
			grid-column: 1;
			grid-row: 3;
			padding-bottom: 4px;
			gap: 0.5rem 1rem;
		}

		h1 {
			font-size: clamp(2.45rem, 11.2vw, 4rem);
		}

		h1 span,
		h1 em {
			display: inline;
		}

		h1 em {
			margin-left: 0.14em;
		}

		.lead-note {
			font-size: 0.88rem;
			max-width: 44ch !important;
		}

		.lit-sheet-paper {
			padding: 8px 8px 8px 26px;
		}

		.sheet-art,
		.sheet-art :global(img) {
			max-height: min(44svh, 350px);
		}

		.primary-action {
			min-height: 44px;
			padding-inline: 0.85rem;
			font-size: 0.84rem;
		}

		.secondary-action {
			font-size: 0.84rem;
		}
	}
</style>
