<script lang="ts">
	import { browser } from '$app/environment';
	import type { Announcement } from '$lib/server/announcements-types';

	interface Props {
		announcement: Announcement | null;
	}

	let { announcement }: Props = $props();

	let dismissed = $state(false);

	const DISMISS_KEY_PREFIX = 'decree_dismissed_';

	function isDismissed(id: string): boolean {
		if (!browser) return false;
		try {
			return sessionStorage.getItem(`${DISMISS_KEY_PREFIX}${id}`) === '1';
		} catch {
			return false;
		}
	}

	function dismiss() {
		if (!announcement) return;
		dismissed = true;
		if (browser) {
			try {
				sessionStorage.setItem(`${DISMISS_KEY_PREFIX}${announcement.id}`, '1');
			} catch {
				// sessionStorage may be unavailable
			}
		}
	}

	let shouldShow = $derived(
		announcement !== null && !dismissed && !isDismissed(announcement?.id ?? '')
	);
</script>

{#if shouldShow && announcement}
	<div class="decree-banner no-select" role="status" aria-label="Announcement">
		<div class="decree-banner-accent" aria-hidden="true"></div>
		<div class="decree-banner-content force-select">
			<h3 class="decree-banner-title font-serif">{announcement.title}</h3>
			<p class="decree-banner-body">{announcement.body}</p>
			{#if announcement.ctaUrl && announcement.ctaLabel}
				<a
					href={announcement.ctaUrl}
					class="decree-banner-cta"
					target="_blank"
					rel="noopener noreferrer"
				>
					{announcement.ctaLabel}
				</a>
			{/if}
		</div>
		<button
			class="decree-banner-dismiss"
			onclick={dismiss}
			aria-label="Dismiss announcement"
			type="button"
		>
			&times;
		</button>
	</div>
{/if}

<style>
	.decree-banner {
		position: relative;
		margin: 0 0.75rem 0.75rem;
		padding: 0.75rem 2.5rem 0.75rem 1rem;
		background: var(--color-decree-paper);
		border: 1px solid var(--color-decree-border);
		border-radius: var(--radius-soft);
		box-shadow: var(--shadow-decree);
		overflow: hidden;
	}

	.decree-banner-accent {
		position: absolute;
		top: 0;
		left: 0;
		bottom: 0;
		width: 3px;
		background: var(--color-decree-gold);
	}

	.decree-banner-content {
		padding-left: 0.5rem;
	}

	.decree-banner-title {
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--color-decree-ink);
		margin: 0 0 0.25rem;
		line-height: 1.3;
	}

	.decree-banner-body {
		font-family: var(--font-family-serif);
		font-size: 0.8rem;
		color: var(--color-decree-ink);
		line-height: 1.5;
		margin: 0;
		opacity: 0.85;
	}

	.decree-banner-cta {
		display: inline-block;
		margin-top: 0.5rem;
		font-family: var(--font-family-sans);
		font-size: 0.7rem;
		font-weight: 500;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		text-decoration: none;
		color: var(--color-decree-gold);
		border-bottom: 1px solid var(--color-decree-gold-soft);
		padding-bottom: 1px;
		transition: color var(--transition-smooth);
	}

	.decree-banner-cta:hover {
		color: var(--color-decree-ink);
	}

	.decree-banner-dismiss {
		position: absolute;
		top: 0.5rem;
		right: 0.5rem;
		width: 1.5rem;
		height: 1.5rem;
		display: flex;
		align-items: center;
		justify-content: center;
		background: transparent;
		border: none;
		color: var(--color-decree-ink);
		opacity: 0.4;
		font-size: 1.1rem;
		line-height: 1;
		cursor: pointer;
		border-radius: 2px;
		transition: opacity var(--transition-smooth);
		padding: 0;
	}

	.decree-banner-dismiss:hover {
		opacity: 0.8;
	}

	.decree-banner-dismiss:focus-visible {
		outline: 2px solid var(--color-decree-gold);
		outline-offset: 1px;
	}

	/* Only show on mobile */
	@media (min-width: 1024px) {
		.decree-banner {
			display: none;
		}
	}
</style>
