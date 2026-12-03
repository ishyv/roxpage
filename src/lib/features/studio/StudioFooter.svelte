<script lang="ts">
	import { page } from '$app/state';
	const pathname = $derived(page.url.pathname);
</script>

<footer class="studio-footer">
	<div class="footer-inner">
		<div class="footer-brand">
			<a href="/" class="footer-mark">
				<span class="pin" aria-hidden="true">×</span>
				Roxxanne<span>XP</span>
			</a>
			<p>Drawings, vertical strips, and late-night streams.</p>
		</div>
		<nav aria-label="More about Rox">
			<a href="/#works" aria-current={pathname === '/' ? 'location' : undefined}>Collection</a>
			<a href="/schedule" aria-current={pathname === '/schedule' ? 'page' : undefined}>Schedule</a>
			<a href="/lore" aria-current={pathname === '/lore' ? 'page' : undefined}>Lore</a>
			<a href="/links" aria-current={pathname === '/links' ? 'page' : undefined}>Links</a>
			<a href="/gallery" aria-current={pathname === '/gallery' ? 'page' : undefined}>Gallery archive</a>
			<a href="/archive#about">Original desk</a>
		</nav>
	</div>
</footer>

<style>
	.studio-footer {
		background: var(--rox-night);
		color: var(--rox-ivory-muted);
		border-top: 1px solid rgba(197, 207, 223, 0.14);
		padding: clamp(28px, 4vw, 44px) clamp(18px, 5.2vw, 86px);
	}

	.footer-inner {
		max-width: 1440px;
		margin-inline: auto !important;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1.25rem 2.5rem;
	}

	.footer-brand {
		display: grid;
		gap: 0.25rem;
	}

	.footer-mark {
		display: inline-flex;
		align-items: baseline;
		gap: 0.35rem;
		font-family: var(--rox-font-display);
		font-size: 1.35rem;
		letter-spacing: -0.03em;
		color: var(--rox-ivory-text);
	}

	.footer-mark .pin {
		font-family: var(--rox-font-sans);
		font-size: 0.9rem;
		font-weight: 700;
		color: var(--rox-margin);
	}

	.footer-mark span:last-child {
		color: var(--rox-lamp);
		font-style: italic;
		margin-left: 0.06em;
	}

	.footer-brand p {
		margin: 0 !important;
		font-size: 0.84rem;
		color: var(--rox-ivory-muted);
	}

	nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem clamp(14px, 2.2vw, 28px);
		font-size: 0.88rem;
	}

	nav a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--rox-ivory-text);
		transition: color 160ms ease;
	}

	nav a:hover,
	nav a[aria-current] {
		color: var(--rox-lamp-bright);
		text-decoration: underline;
		text-underline-offset: 0.28em;
		text-decoration-color: var(--rox-lamp);
	}
</style>
