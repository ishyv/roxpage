<script lang="ts">
	import WorkArt from './WorkArt.svelte';
	import SaveWork from './SaveWork.svelte';
	import { type Work } from './workroom';
	import { activePlate } from '$lib/features/studio/active-plate.svelte';

	let {
		studies = [],
		comic,
		process = [],
		saved = []
	}: {
		studies?: ReadonlyArray<Work>;
		comic?: Work;
		process?: ReadonlyArray<Work>;
		saved?: ReadonlyArray<string>;
	} = $props();

	const anchorSheet = $derived(studies[0]);
	const counterPair = $derived(studies.slice(1, 3));
</script>

{#if anchorSheet}
	<!-- Act II-A: Unfolded Ivory Monograph Spread (Zero Card Boxes) -->
	<section id="studies" class="ruled-surface anchor-spread" aria-label="Featured character spread">
		<div class="anchor-inner">
			<figure class="monumental-sheet">
				<a
					class={['anchor-art', { 'ink-multiply': anchorSheet.blendOnPaper }]}
					href={'/work/' + anchorSheet.slug}
					style:view-transition-name={activePlate.matches(anchorSheet.slug, 'sequence')
						? 'active-work-plate'
						: undefined}
					onpointerdown={() => activePlate.arm(anchorSheet.slug, 'sequence')}
					onclick={() => activePlate.arm(anchorSheet.slug, 'sequence')}
				>
					{#if saved.includes(anchorSheet.slug)}
						<span class="rox-save-flag pin-flag">Saved</span>
					{/if}
					<WorkArt work={anchorSheet} sizes="(max-width: 900px) 94vw, 68vw" />
				</a>

				<figcaption class="anchor-margin">
					<h2>{anchorSheet.title}</h2>
					{#if anchorSheet.description}
						<p>{anchorSheet.description}</p>
					{/if}
					<a
						class="inspect-line"
						href={'/work/' + anchorSheet.slug}
						onpointerdown={() => activePlate.arm(anchorSheet.slug, 'sequence')}
						onclick={() => activePlate.arm(anchorSheet.slug, 'sequence')}
					>
						Inspect plate <span aria-hidden="true">↗</span>
					</a>
				</figcaption>
			</figure>
		</div>

		<!-- Steep -6deg Manhwa Blade Cut into Twilight Counter-Spread -->
		<div class="blade-to-twilight" aria-hidden="true">
			<svg viewBox="0 0 1440 124" preserveAspectRatio="none" focusable="false">
				<polygon fill="#0c1220" points="0,12 1440,116 1440,124 0,124" />
				<line x1="0" y1="12" x2="1440" y2="116" stroke="rgba(220, 66, 72, 0.55)" stroke-width="1.5" />
			</svg>
		</div>
	</section>
{/if}

{#if counterPair.length}
	<!-- Act II-B: Twilight Counter-Slash (Foreshortened Slate & Split Sketch) -->
	<section class="twilight-spread" aria-label="Contrasting studies">
		<div class="twilight-inner">
			{#each counterPair as item, idx (item.slug)}
				<figure class={['twilight-figure', idx === 0 ? 'tall-left' : 'wide-right']}>
					<a
						class="twilight-art"
						href={'/work/' + item.slug}
						style:view-transition-name={activePlate.matches(item.slug, 'sequence')
							? 'active-work-plate'
							: undefined}
						onpointerdown={() => activePlate.arm(item.slug, 'sequence')}
						onclick={() => activePlate.arm(item.slug, 'sequence')}
					>
						{#if saved.includes(item.slug)}
							<span class="rox-save-flag pin-flag">Saved</span>
						{/if}
						<WorkArt work={item} sizes="(max-width: 860px) 92vw, 46vw" />
					</a>
					<figcaption class="twilight-caption">
						<div>
							<h3>{item.title}</h3>
							{#if item.description}
								<p>{item.description}</p>
							{/if}
						</div>
						<a
							href={'/work/' + item.slug}
							aria-label={'Inspect ' + item.title}
							onpointerdown={() => activePlate.arm(item.slug, 'sequence')}
							onclick={() => activePlate.arm(item.slug, 'sequence')}
						>
							Plate <span aria-hidden="true">↗</span>
						</a>
					</figcaption>
				</figure>
			{/each}
		</div>
	</section>
{/if}

{#if comic}
	<!-- Act III: Spotlight-Tracked Vertical Comic Reading Well -->
	<section id="comic-strip" class="comic-sanctuary" aria-labelledby="comic-heading">
		<div class="sanctuary-inner">
			<header class="strip-whisper">
				<h2 id="comic-heading">Three panels, <em>one margin line.</em></h2>
			</header>

			<div class="strip-monolith" data-comic-strip>
				<a
					class="strip-board"
					href={'/work/' + comic.slug}
					aria-label={'Open plate for ' + comic.title}
					style:view-transition-name={activePlate.matches(comic.slug, 'comic')
						? 'active-work-plate'
						: undefined}
					onpointerdown={() => activePlate.arm(comic.slug, 'comic')}
					onclick={() => activePlate.arm(comic.slug, 'comic')}
				>
					<WorkArt work={comic} sizes="(max-width: 680px) 92vw, 560px" />
				</a>

				<footer class="strip-foot">
					<a class="strip-open-orig" href={comic.original}>
						Open full-size comic <span aria-hidden="true">↗</span>
					</a>
					<a
						class="strip-open-plate"
						href={'/work/' + comic.slug}
						onpointerdown={() => activePlate.arm(comic.slug, 'comic')}
						onclick={() => activePlate.arm(comic.slug, 'comic')}
					>
						{comic.title} plate <span aria-hidden="true">→</span>
					</a>
					{#key comic.slug}
						<SaveWork slug={comic.slug} tone="dark" />
					{/key}
				</footer>
			</div>
		</div>
	</section>
{/if}

{#if process.length}
	<!-- Act IV: 9:16 Backlit Cel Table (Official Channel Recordings, Zero 4:3 Pillarboxes) -->
	<section id="process-desk" class="cel-darkroom" aria-labelledby="process-heading">
		<div class="darkroom-inner">
			<div class="darkroom-copy">
				<h2 id="process-heading">In motion, <em>off the cuff.</em></h2>
				<p class="provenance-whisper">
					Standalone shorts from <a href="https://www.youtube.com/@RoxxanneXP">@RoxxanneXP on YouTube</a>—kept distinct from archive illustrations.
				</p>
			</div>

			<div class="cel-pair">
				{#each process as clip, i (clip.slug)}
					<div class={['cel-strip', { 'cel-offset': i === 1 }]}>
						<a
							class="cel-aperture"
							href={'/work/' + clip.slug}
							style:view-transition-name={activePlate.matches(clip.slug, 'process')
								? 'active-work-plate'
								: undefined}
							onpointerdown={() => activePlate.arm(clip.slug, 'process')}
							onclick={() => activePlate.arm(clip.slug, 'process')}
						>
							<WorkArt work={clip} sizes="(max-width: 720px) 46vw, 272px" />
							<span class="cel-reel-mark" aria-hidden="true">▶ Short</span>
						</a>

						<div class="cel-meta">
							<h3>
								<a
									href={'/work/' + clip.slug}
									onpointerdown={() => activePlate.arm(clip.slug, 'process')}
									onclick={() => activePlate.arm(clip.slug, 'process')}
								>{clip.title}</a>
							</h3>
							<div class="cel-actions">
								{#if clip.source}
									<a class="watch-cel" href={clip.source.url}>
										{clip.source.label} <span aria-hidden="true">↗</span>
									</a>
								{/if}
								<a
									class="cel-detail"
									href={'/work/' + clip.slug}
									onpointerdown={() => activePlate.arm(clip.slug, 'process')}
									onclick={() => activePlate.arm(clip.slug, 'process')}
								>
									Plate <span aria-hidden="true">→</span>
								</a>
							</div>
						</div>
					</div>
				{/each}
			</div>
		</div>

		<!-- Diagonal Ivory Blade Opening onto the Unboxed Salon Wall (#works) -->
		<div class="blade-to-salon" aria-hidden="true">
			<svg viewBox="0 0 1440 116" preserveAspectRatio="none" focusable="false">
				<polygon fill="var(--rox-sheet)" points="0,106 1440,12 1440,116 0,116" />
				<line x1="0" y1="106" x2="1440" y2="12" stroke="rgba(240, 190, 103, 0.62)" stroke-width="1.5" />
			</svg>
		</div>
	</section>
{/if}

<style>
	/* Act II-A: Monumental Unboxed Character Spread */
	.anchor-spread {
		scroll-margin-top: 20px;
	}

	.anchor-inner {
		max-width: 1520px;
		margin-inline: auto !important;
		padding: clamp(32px, 5vw, 76px) clamp(18px, 4.8vw, 82px) clamp(24px, 4vw, 56px)
			calc(var(--rox-spine-offset) + clamp(16px, 2.8vw, 42px));
	}

	.monumental-sheet {
		margin: 0 !important;
		display: grid;
		grid-template-columns: minmax(0, 1.55fr) minmax(240px, 0.65fr);
		align-items: end;
		gap: clamp(22px, 4vw, 58px);
	}

	.anchor-art {
		position: relative;
		display: block;
		clip-path: polygon(0 0, 100% 0, 100% calc(100% - 26px), calc(100% - 32px) 100%, 0 100%);
		filter: drop-shadow(0 30px 62px rgba(9, 13, 24, 0.2));
		transition: transform 260ms var(--rox-ease-out);
	}

	@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
		.anchor-art:hover {
			transform: translateY(-4px);
		}
	}

	.anchor-art :global(img) {
		width: 100%;
		height: auto;
		display: block;
	}

	.pin-flag {
		position: absolute;
		top: 12px;
		right: 12px;
		z-index: 3;
	}

	.anchor-margin {
		display: grid;
		gap: 0.85rem;
		padding-bottom: 0.5rem;
		border-left: 1.5px solid rgba(59, 152, 226, 0.42);
		padding-left: 1.25rem;
	}

	.anchor-margin h2 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: clamp(2.2rem, 3.8vw, 3.5rem);
		line-height: 0.92;
		letter-spacing: -0.045em;
		color: var(--rox-ink);
	}

	.anchor-margin p {
		margin: 0 !important;
		font-size: 0.94rem;
		line-height: 1.54;
		color: var(--rox-ink-soft);
		max-width: 34ch !important;
	}

	.inspect-line {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 44px;
		width: fit-content;
		font-size: 0.88rem;
		font-weight: 650;
		color: var(--rox-margin) !important;
	}

	.inspect-line:hover {
		text-decoration: underline;
		text-underline-offset: 0.26em;
	}

	.blade-to-twilight,
	.blade-to-salon {
		height: clamp(56px, 7.5vw, 112px);
		pointer-events: none;
	}

	.blade-to-twilight svg,
	.blade-to-salon svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* Act II-B: Twilight Counter-Slash */
	.twilight-spread {
		background:
			radial-gradient(50% 60% at 24% 40%, rgba(59, 152, 226, 0.1) 0%, rgba(12, 18, 32, 0) 72%),
			linear-gradient(180deg, #0c1220 0%, var(--rox-night) 100%);
		color: var(--rox-ivory-text);
		padding: clamp(24px, 4vw, 56px) clamp(18px, 5vw, 88px) clamp(44px, 7vw, 96px) !important;
	}

	.twilight-inner {
		max-width: 1460px;
		margin-inline: auto !important;
		display: grid;
		grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
		gap: clamp(28px, 5.5vw, 84px);
		align-items: center;
	}

	.twilight-figure {
		margin: 0 !important;
		display: grid;
		gap: 0.9rem;
	}

	.twilight-figure.wide-right {
		align-self: start;
		padding-top: clamp(0px, 6vw, 88px);
	}

	.twilight-art {
		position: relative;
		display: block;
		box-shadow: 0 32px 72px rgba(2, 4, 10, 0.72);
		transition: transform 240ms var(--rox-ease-out);
	}

	@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
		.twilight-art:hover {
			transform: translateY(-4px);
		}
	}

	.twilight-figure.tall-left .twilight-art {
		mask-image: linear-gradient(180deg, transparent 0%, #000 18%, #000 94%, transparent 100%);
	}

	.twilight-figure.tall-left .twilight-art :global(img) {
		max-height: min(80svh, 760px);
		width: 100%;
		object-fit: contain;
	}

	.twilight-figure.wide-right .twilight-art :global(img) {
		width: 100%;
		height: auto;
	}

	.twilight-caption {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
		border-top: 1px solid rgba(240, 190, 103, 0.22);
		padding-top: 0.75rem;
	}

	.twilight-caption h3 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: clamp(1.65rem, 2.6vw, 2.35rem);
		line-height: 1;
		letter-spacing: -0.035em;
		color: var(--rox-ivory-text);
	}

	.twilight-caption p {
		margin: 0.4rem 0 0 !important;
		font-size: 0.88rem;
		color: var(--rox-ivory-muted);
		max-width: 44ch !important;
	}

	.twilight-caption a {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		min-height: 40px;
		white-space: nowrap;
		font-size: 0.86rem;
		color: var(--rox-lamp-bright);
	}

	.twilight-caption a:hover {
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	/* Act III: Spotlight-Tracked Vertical Comic Sanctuary */
	.comic-sanctuary {
		background:
			radial-gradient(52% 46% at 50% 24%, rgba(240, 190, 103, 0.12) 0%, rgba(7, 10, 18, 0) 76%),
			var(--rox-night);
		color: var(--rox-ivory-text);
		padding: clamp(28px, 5vw, 72px) clamp(16px, 4vw, 64px) clamp(48px, 7vw, 96px) !important;
	}

	.sanctuary-inner {
		max-width: 780px;
		margin-inline: auto !important;
		display: grid;
		justify-items: center;
		gap: clamp(18px, 3vw, 32px);
	}

	.strip-whisper {
		text-align: center;
	}

	.strip-whisper h2,
	.darkroom-copy h2 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: clamp(2.5rem, 5.2vw, 4.6rem);
		line-height: 0.88;
		letter-spacing: -0.048em;
		color: var(--rox-ivory-text);
	}

	.strip-whisper h2 em,
	.darkroom-copy h2 em {
		font-style: italic;
		color: var(--rox-lamp-bright);
	}

	.strip-monolith {
		width: min(100%, 560px);
		display: grid;
		gap: 1.15rem;
	}

	.strip-board {
		display: block;
		background: #faf8f2;
		padding: clamp(6px, 1.2vw, 12px);
		box-shadow:
			0 36px 84px rgba(0, 0, 0, 0.78),
			0 0 60px rgba(240, 190, 103, 0.09);
	}

	@supports ((animation-timeline: scroll()) and (animation-range: 0% 100%)) {
		@media (prefers-reduced-motion: no-preference) {
			.comic-sanctuary {
				view-timeline: --rox-comic block;
			}

			.strip-board {
				animation: comic-lamp-focus auto linear both;
				animation-timeline: --rox-comic;
				animation-range: entry 15% cover 38%;
			}
		}
	}

	@keyframes comic-lamp-focus {
		from {
			opacity: 0.62;
			transform: translate3d(0, 22px, 0) scale(0.985);
		}
		to {
			opacity: 1;
			transform: translate3d(0, 0, 0) scale(1);
		}
	}

	.strip-board :global(img) {
		width: 100%;
		height: auto;
		display: block;
	}

	.strip-foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.65rem 0.95rem;
	}

	.strip-open-orig {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		min-height: 44px;
		padding: 0 1rem;
		background: var(--rox-lamp);
		color: var(--rox-ink) !important;
		font-size: 0.86rem;
		font-weight: 700;
	}

	.strip-open-orig:hover {
		background: var(--rox-lamp-bright);
	}

	.strip-open-plate {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 44px;
		padding: 0 0.75rem;
		border: 1px solid rgba(183, 194, 214, 0.28);
		font-size: 0.86rem;
		color: var(--rox-ivory-text);
	}

	.strip-open-plate:hover {
		border-color: var(--rox-lamp);
		color: var(--rox-lamp-bright);
	}

	/* Act IV: 9:16 Backlit Cel Table */
	.cel-darkroom {
		background:
			radial-gradient(48% 58% at 68% 45%, rgba(240, 190, 103, 0.12) 0%, rgba(7, 10, 18, 0) 74%),
			linear-gradient(180deg, var(--rox-night) 0%, #0b111f 90%);
		color: var(--rox-ivory-text);
	}

	.darkroom-inner {
		max-width: 1380px;
		margin-inline: auto !important;
		padding: clamp(20px, 4vw, 52px) clamp(18px, 5vw, 84px) clamp(32px, 5vw, 68px);
		display: grid;
		grid-template-columns: minmax(250px, 0.75fr) minmax(0, 1.25fr);
		align-items: center;
		gap: clamp(28px, 5vw, 72px);
	}

	.darkroom-copy {
		display: grid;
		gap: 1rem;
	}

	.provenance-whisper {
		margin: 0 !important;
		max-width: 34ch !important;
		font-size: 0.88rem;
		line-height: 1.52;
		color: var(--rox-ivory-muted);
		border-left: 1.5px solid var(--rox-margin);
		padding-left: 0.9rem;
	}

	.provenance-whisper a {
		color: var(--rox-lamp-bright);
		text-decoration: underline;
		text-underline-offset: 0.24em;
	}

	.cel-pair {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: flex-start;
		gap: clamp(22px, 4vw, 48px);
	}

	.cel-strip {
		width: min(100%, 272px);
		display: grid;
		gap: 0.85rem;
	}

	.cel-strip.cel-offset {
		margin-top: clamp(0px, 5vw, 56px);
	}

	/*
	 * True 9:16 Vertical Short Aperture:
	 * Crops away the blurry 4:3 YouTube thumbnail pillarbox sidebars completely.
	 */
	.cel-aperture {
		position: relative;
		display: block;
		aspect-ratio: 9 / 16;
		overflow: hidden;
		background: #05070d;
		border: 1px solid rgba(240, 190, 103, 0.34);
		box-shadow:
			0 28px 64px rgba(0, 0, 0, 0.72),
			0 0 32px rgba(240, 190, 103, 0.1);
		transition: transform 220ms var(--rox-ease-out), border-color 220ms ease;
	}

	@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
		.cel-aperture:hover {
			transform: translateY(-4px);
			border-color: var(--rox-lamp);
		}
	}

	.cel-aperture :global(picture),
	.cel-aperture :global(img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center;
	}

	.cel-reel-mark {
		position: absolute;
		bottom: 10px;
		left: 10px;
		padding: 0.22rem 0.55rem;
		background: rgba(7, 10, 18, 0.86);
		backdrop-filter: blur(6px);
		border: 1px solid rgba(240, 190, 103, 0.45);
		color: var(--rox-lamp-bright);
		font-size: 0.72rem;
		font-weight: 700;
		letter-spacing: 0.03em;
	}

	.cel-meta {
		display: grid;
		gap: 0.45rem;
	}

	.cel-meta h3 {
		margin: 0 !important;
		font-family: var(--rox-font-display);
		font-style: normal;
		font-weight: 400;
		font-size: 1.45rem;
		line-height: 1.04;
		color: var(--rox-ivory-text);
	}

	.cel-meta h3 a:hover {
		color: var(--rox-lamp-bright);
	}

	.cel-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.65rem 1rem;
		font-size: 0.84rem;
	}

	.watch-cel {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 40px;
		color: var(--rox-lamp-bright) !important;
		font-weight: 650;
	}

	.watch-cel:hover {
		text-decoration: underline;
		text-underline-offset: 0.24em;
	}

	.cel-detail {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		min-height: 40px;
		color: var(--rox-ivory-muted);
	}

	.cel-detail:hover {
		color: var(--rox-ivory-text);
	}

	@media (max-width: 900px) {
		.anchor-inner {
			padding: 24px 16px 20px calc(var(--rox-spine-offset) + 12px);
		}

		.monumental-sheet {
			grid-template-columns: minmax(0, 1fr);
			gap: 16px;
		}

		.twilight-inner {
			grid-template-columns: minmax(0, 1fr);
			gap: 32px;
		}

		.twilight-figure.wide-right {
			padding-top: 0;
		}

		.darkroom-inner {
			grid-template-columns: minmax(0, 1fr);
			gap: 24px;
		}

		.cel-pair {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 14px;
		}

		.cel-strip {
			width: 100%;
		}

		.cel-strip.cel-offset {
			margin-top: 24px;
		}
	}
</style>
