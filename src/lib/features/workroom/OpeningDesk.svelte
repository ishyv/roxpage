<script lang="ts">
	import WorkArt from './WorkArt.svelte';
	import type { Work } from './workroom';
	import { activePlate } from '$lib/features/studio/active-plate.svelte';

	let { work, hasNextMovement = false }: { work?: Work; hasNextMovement?: boolean } = $props();

	const hasSplitTrace = $derived(work?.slug === 'lunch-study');

	let litSheetEl = $state<HTMLDivElement | null>(null);
	let creaseLineEl = $state<SVGLineElement | null>(null);
	let creaseGlowEl = $state<SVGPolygonElement | null>(null);
	let figureEl = $state<HTMLElement | null>(null);

	function attachLampResponse(stage: HTMLElement) {
		const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
		const reduced = matchMedia('(prefers-reduced-motion: reduce)');
		if (!finePointer.matches || reduced.matches) return;

		let targetShift = 0;
		let currentShift = 0;
		let targetX = 0;
		let targetY = 0;
		let curX = 0;
		let curY = 0;
		let raf = 0;

		const tick = () => {
			currentShift += (targetShift - currentShift) * 0.12;
			curX += (targetX - curX) * 0.1;
			curY += (targetY - curY) * 0.1;

			const topCut = 50 + currentShift;
			const botCut = 25 + currentShift;

			if (litSheetEl) {
				litSheetEl.style.clipPath = `polygon(${topCut.toFixed(2)}% 0%, 100% 0%, 100% 100%, ${botCut.toFixed(2)}% 100%)`;
			}
			if (creaseLineEl) {
				creaseLineEl.setAttribute('x1', topCut.toFixed(2));
				creaseLineEl.setAttribute('x2', botCut.toFixed(2));
			}
			if (creaseGlowEl) {
				creaseGlowEl.setAttribute(
					'points',
					`${(topCut - 3.6).toFixed(2)},0 ${(topCut + 0.5).toFixed(2)},0 ${(botCut + 0.5).toFixed(2)},100 ${(botCut - 3.6).toFixed(2)},100`
				);
			}
			if (figureEl) {
				figureEl.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0)`;
			}

			if (
				Math.abs(targetShift - currentShift) > 0.04 ||
				Math.abs(targetX - curX) > 0.08 ||
				Math.abs(targetY - curY) > 0.08
			) {
				raf = requestAnimationFrame(tick);
			} else {
				raf = 0;
			}
		};

		const onMove = (e: PointerEvent) => {
			if (reduced.matches) return;
			if (litSheetEl && litSheetEl.style.transition !== 'none') {
				litSheetEl.style.transition = 'none';
			}
			const rect = stage.getBoundingClientRect();
			const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
			const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
			targetShift = Math.max(-7.5, Math.min(7.5, -nx * 14));
			targetX = nx * 10;
			targetY = ny * 7;
			if (!raf) raf = requestAnimationFrame(tick);
		};

		const onLeave = () => {
			targetShift = 0;
			targetX = 0;
			targetY = 0;
			if (!raf) raf = requestAnimationFrame(tick);
		};

		stage.addEventListener('pointermove', onMove, { passive: true });
		stage.addEventListener('pointerleave', onLeave, { passive: true });

		return () => {
			stage.removeEventListener('pointermove', onMove);
			stage.removeEventListener('pointerleave', onLeave);
			cancelAnimationFrame(raf);
		};
	}
</script>

<section
	class="split-stage"
	data-studio-opening
	aria-labelledby="studio-lead-heading"
	{@attach attachLampResponse}
>
	<!-- Tactile Chiaroscuro Deckle-Paper Raking Light Atmosphere -->
	<div class="chiaroscuro-backdrop" aria-hidden="true">
		<picture>
			<source
				type="image/avif"
				srcset="/rox_page_assets/workroom/studio-chiaroscuro-1600.avif 1600w"
				sizes="100vw"
			/>
			<source
				type="image/webp"
				srcset="/rox_page_assets/workroom/studio-chiaroscuro-960.webp 960w, /rox_page_assets/workroom/studio-chiaroscuro-1600.webp 1600w"
				sizes="100vw"
			/>
			<img
				src="/rox_page_assets/workroom/studio-chiaroscuro-1600.webp"
				alt=""
				width="1600"
				height="900"
				decoding="async"
				fetchpriority="low"
			/>
		</picture>
	</div>

	<div class="stage-grid">
		<div class="sculpted-copy">
			<h1 id="studio-lead-heading">
				<span>Line first,</span>
				<em>then light.</em>
			</h1>

			<div class="minimal-triggers">
				{#if work}
					<a
						class="plate-trigger"
						href={'/work/' + work.slug}
						onpointerdown={() => activePlate.arm(work.slug, 'opening')}
						onclick={() => activePlate.arm(work.slug, 'opening')}
					>
						<span>{work.title}</span>
						<span class="cue" aria-hidden="true">↗</span>
					</a>
				{/if}
				<a class="scroll-trigger" href={hasNextMovement ? '#studies' : '#works'}>
					{hasNextMovement ? 'Unfold sheets' : 'Collection'} <span aria-hidden="true">↓</span>
				</a>
			</div>
		</div>

		{#if work}
			<figure class="exposure-monolith" bind:this={figureEl}>
				<a
					class="exposure-link"
					href={'/work/' + work.slug}
					aria-label={'Open ' + work.title}
					data-opening-art
					style:view-transition-name={activePlate.matches(work.slug, 'opening')
						? 'active-work-plate'
						: undefined}
					onpointerdown={() => activePlate.arm(work.slug, 'opening')}
					onclick={() => activePlate.arm(work.slug, 'opening')}
				>
					{#if hasSplitTrace}
						<!--
						  Pixel-Registered Dual-Layer Split Exposure:
						  1. Nocturnal Shadow Trace (unbound glowing cyan rulings, crimson margin, cerulean eyes)
						  2. Raking-Lit Ivory Paper Sheet clipped diagonally right between Rox's eyes
						-->
						<div class="registered-frame">
							<picture class="trace-layer" aria-hidden="true">
								<source
									type="image/avif"
									srcset="/rox_page_assets/workroom/lunch-study-trace-1024.avif 1024w"
									sizes="(max-width: 860px) 88vw, 48vw"
								/>
								<source
									type="image/webp"
									srcset="/rox_page_assets/workroom/lunch-study-trace-640.webp 640w, /rox_page_assets/workroom/lunch-study-trace-1024.webp 1024w"
									sizes="(max-width: 860px) 88vw, 48vw"
								/>
								<img
									src="/rox_page_assets/workroom/lunch-study-trace-1024.webp"
									alt=""
									width="1275"
									height="1539"
									decoding="async"
								/>
							</picture>

							<div class="lit-paper-layer" bind:this={litSheetEl}>
								<div class="paper-stock ink-multiply">
									<WorkArt
										{work}
										priority
										sizes="(max-width: 860px) 88vw, 48vw"
									/>
								</div>
							</div>

							<!-- Golden Specular Paper Crease & Directional Shadow Along the Diagonal Fold -->
							<svg
								class="crease-overlay"
								viewBox="0 0 100 100"
								preserveAspectRatio="none"
								aria-hidden="true"
							>
								<defs>
									<linearGradient id="crease-cast-shadow" x1="100%" y1="0%" x2="0%" y2="0%">
										<stop offset="0%" stop-color="#02040a" stop-opacity="0.76" />
										<stop offset="100%" stop-color="#02040a" stop-opacity="0" />
									</linearGradient>
									<linearGradient id="crease-gold-rim" x1="0%" y1="0%" x2="0%" y2="100%">
										<stop offset="0%" stop-color="#fff0c4" stop-opacity="0.95" />
										<stop offset="48%" stop-color="#f0be67" stop-opacity="0.88" />
										<stop offset="100%" stop-color="#d89b44" stop-opacity="0.55" />
									</linearGradient>
								</defs>
								<polygon
									bind:this={creaseGlowEl}
									fill="url(#crease-cast-shadow)"
									points="46.4,0 50.5,0 25.5,100 21.4,100"
								/>
								<line
									bind:this={creaseLineEl}
									x1="50"
									y1="0"
									x2="25"
									y2="100"
									stroke="url(#crease-gold-rim)"
									stroke-width="0.48"
									vector-effect="non-scaling-stroke"
								/>
							</svg>
						</div>
					{:else}
						<div class="fallback-monolith">
							<WorkArt {work} priority sizes="(max-width: 860px) 92vw, 54vw" />
						</div>
					{/if}
				</a>
			</figure>
		{/if}
	</div>

	<!-- Full-Viewport Diagonal Manhwa Blade Slash Unfolding into Act II -->
	<div class="blade-slash" data-gutter-bevel aria-hidden="true">
		<svg viewBox="0 0 1440 132" preserveAspectRatio="none" focusable="false">
			<defs>
				<linearGradient id="blade-ivory" x1="20%" y1="0%" x2="85%" y2="100%">
					<stop offset="0%" stop-color="#fbf5e8" />
					<stop offset="65%" stop-color="#f6efe0" />
					<stop offset="100%" stop-color="#f6efe0" />
				</linearGradient>
				<linearGradient id="blade-rim" x1="0%" y1="0%" x2="100%" y2="0%">
					<stop offset="0%" stop-color="#dc4248" stop-opacity="0.7" />
					<stop offset="28%" stop-color="#fae0a8" stop-opacity="0.95" />
					<stop offset="100%" stop-color="#f0be67" stop-opacity="0.45" />
				</linearGradient>
			</defs>
			<polygon fill="rgba(2, 4, 10, 0.7)" points="0,116 1440,10 1440,132 0,132" />
			<polygon fill="url(#blade-ivory)" points="0,122 1440,18 1440,132 0,132" />
			<line x1="0" y1="122" x2="1440" y2="18" stroke="url(#blade-rim)" stroke-width="2" />
		</svg>
	</div>
</section>

<style>
	.split-stage {
		position: relative;
		min-height: min(100svh, 980px);
		padding-top: 64px !important;
		background:
			radial-gradient(58% 68% at 72% 28%, rgba(240, 190, 103, 0.14) 0%, rgba(7, 10, 18, 0) 70%),
			radial-gradient(36% 42% at 44% 34%, rgba(59, 152, 226, 0.11) 0%, rgba(7, 10, 18, 0) 68%),
			var(--rox-night);
		color: var(--rox-ivory-text);
		display: grid;
		grid-template-rows: 1fr auto;
		overflow: clip;
		isolation: isolate;
	}

	/* Tactile Deckle-Paper Raking Light Backdrop */
	.chiaroscuro-backdrop {
		position: absolute;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		opacity: 0.44;
		mix-blend-mode: lighten;
		mask-image: linear-gradient(180deg, #000 0%, #000 68%, transparent 98%);
	}

	.chiaroscuro-backdrop picture,
	.chiaroscuro-backdrop img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: right top;
	}

	.stage-grid {
		position: relative;
		z-index: 2;
		width: min(100%, 1560px);
		margin-inline: auto !important;
		padding: clamp(8px, 1.8vh, 24px) clamp(18px, 4.6vw, 76px) 0;
		display: grid;
		grid-template-columns: minmax(260px, 0.72fr) minmax(0, 1.28fr);
		align-items: center;
		gap: clamp(16px, 3vw, 48px);
	}

	.sculpted-copy {
		display: grid;
		gap: clamp(22px, 3.6vh, 38px);
		align-self: center;
		z-index: 3;
	}

	h1 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-weight: 400;
		font-size: clamp(3.9rem, 8.2vw, 8.1rem);
		line-height: 0.83;
		letter-spacing: -0.058em;
		color: var(--rox-ivory-text);
	}

	h1 span {
		display: block;
	}

	h1 em {
		display: block;
		font-style: italic;
		color: var(--rox-lamp-bright);
		margin-top: 0.05em;
		text-shadow: 0 12px 38px rgba(240, 190, 103, 0.22);
	}

	.minimal-triggers {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.75rem;
	}

	.plate-trigger {
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 46px;
		padding: 0 1.1rem;
		border: 1px solid rgba(240, 190, 103, 0.48);
		border-left: 2.5px solid var(--rox-margin);
		background: rgba(13, 19, 33, 0.68);
		backdrop-filter: blur(8px);
		color: var(--rox-ivory-text) !important;
		font-size: 0.9rem;
		font-weight: 600;
		letter-spacing: 0.01em;
		transition: background-color 180ms ease, border-color 180ms ease, transform 180ms var(--rox-ease-out);
	}

	.plate-trigger .cue {
		color: var(--rox-lamp);
	}

	@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
		.plate-trigger:hover {
			background: rgba(240, 190, 103, 0.14);
			border-color: var(--rox-lamp);
			transform: translateY(-2px);
		}
	}

	.scroll-trigger {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 44px;
		font-size: 0.88rem;
		color: var(--rox-ivory-muted);
	}

	.scroll-trigger:hover {
		color: var(--rox-lamp-bright);
	}

	/* Monumental Unbound Figure Monolith */
	.exposure-monolith {
		margin: 0 !important;
		justify-self: center;
		width: min(100%, 660px);
		will-change: transform;
	}

	.exposure-link {
		display: block;
		position: relative;
	}

	.registered-frame {
		position: relative;
		width: min(100%, 610px);
		max-height: 75svh;
		aspect-ratio: 1275 / 1539;
		margin-inline: auto;
	}

	.trace-layer {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		filter: drop-shadow(0 0 18px rgba(59, 152, 226, 0.28));
	}

	.trace-layer img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	/*
	 * Lit Ivory Paper Plane:
	 * Clipped diagonally right between Rox's eyes (50% top -> 25% bottom),
	 * catching warm upper-right studio illumination while fusing linework via multiply.
	 */
	.lit-paper-layer {
		position: absolute;
		inset: 0;
		clip-path: polygon(50% 0%, 100% 0%, 100% 100%, 25% 100%);
		will-change: clip-path;
	}

	@media (prefers-reduced-motion: no-preference) {
		.lit-paper-layer {
			transition: clip-path 920ms var(--rox-ease-out);
			@starting-style {
				clip-path: polygon(88% 0%, 100% 0%, 100% 100%, 68% 100%);
			}
		}
	}

	.paper-stock {
		width: 100%;
		height: 100%;
		background:
			radial-gradient(88% 82% at 76% 18%, #fcf5e6 0%, #f3e7d0 58%, #dfcfb2 100%);
		box-shadow: inset 0 0 42px rgba(240, 190, 103, 0.22);
		clip-path: polygon(0 2.4%, 98.4% 0.6%, 100% 95.5%, calc(100% - 26px) 100%, 0 99.2%);
	}

	.paper-stock :global(picture),
	.paper-stock :global(img) {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	.crease-overlay {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	.crease-overlay line {
		stroke-width: 1.6px;
	}

	.fallback-monolith {
		max-height: 70svh;
		display: grid;
		place-items: center;
	}

	.blade-slash {
		position: relative;
		z-index: 4;
		height: clamp(64px, 8.2vw, 118px);
		margin-top: -28px;
		pointer-events: none;
	}

	.blade-slash svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* Native Compositor Scroll Lift into Act II */
	@supports ((animation-timeline: scroll()) and (animation-range: 0% 100%)) {
		@media (prefers-reduced-motion: no-preference) {
			.split-stage {
				view-timeline: --rox-split block;
			}

			.registered-frame {
				animation: monolith-drift auto linear both;
				animation-timeline: --rox-split;
				animation-range: exit 0% exit 78%;
			}

			.sculpted-copy {
				animation: copy-recede auto linear both;
				animation-timeline: --rox-split;
				animation-range: exit 0% exit 65%;
			}
		}
	}

	@keyframes monolith-drift {
		from {
			transform: translate3d(0, 0, 0) scale(1);
			opacity: 1;
		}
		to {
			transform: translate3d(0, -42px, 0) scale(0.96);
			opacity: 0.42;
		}
	}

	@keyframes copy-recede {
		from {
			transform: translate3d(0, 0, 0);
			opacity: 1;
		}
		to {
			transform: translate3d(0, -34px, 0);
			opacity: 0.25;
		}
	}

	@media (max-width: 860px) {
		.split-stage {
			min-height: min(100svh, 880px);
			padding-top: 58px !important;
		}

		.stage-grid {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto auto;
			padding: 8px 16px 0;
			gap: 10px;
			align-content: start;
		}

		.sculpted-copy {
			gap: 10px;
		}

		h1 {
			font-size: clamp(2.85rem, 12.6vw, 4.4rem);
		}

		h1 span,
		h1 em {
			display: inline;
		}

		h1 em {
			margin-left: 0.14em;
		}

		.registered-frame {
			width: min(84vw, 370px);
			max-height: 54svh;
		}

		.minimal-triggers {
			gap: 0.5rem 1.1rem;
		}

		.plate-trigger {
			min-height: 42px;
			padding: 0 0.85rem;
			font-size: 0.83rem;
		}

		.blade-slash {
			height: 56px;
			margin-top: -14px;
		}
	}
</style>
