<script lang="ts">
	/**
	 * Skip to content link for accessibility
	 * - Visible only on keyboard focus
	 * - Theme-matched styling
	 */
	import { browser } from '$app/environment';
	
	interface Props {
		targetId?: string;
		label?: string;
	}

	let {
		targetId = 'main-content',
		label = 'Skip to content'
	}: Props = $props();

	function handleClick(e: Event) {
		if (!browser) return;
		
		e.preventDefault();
		const target = document.getElementById(targetId);
		if (target) {
			target.tabIndex = -1;
			target.focus();
			target.scrollIntoView({ behavior: 'smooth' });
			// Remove tabindex after blur to keep it non-focusable
			target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
		}
	}
</script>

<a
	href="#{targetId}"
	class="skip-link"
	onclick={handleClick}
>
	{label}
</a>

<style>
	.skip-link {
		position: fixed;
		top: -100%;
		left: 50%;
		transform: translateX(-50%);
		z-index: 10000;
		padding: 0.75rem 1.25rem;
		background: var(--color-ink);
		color: var(--color-paper);
		font-family: var(--font-family-sans);
		font-size: 0.875rem;
		font-weight: 500;
		text-decoration: none;
		border-radius: 0 0 4px 4px;
		box-shadow: var(--shadow-lift);
		transition: top 0.2s ease;
	}

	.skip-link:focus {
		top: 0;
		outline: 3px solid var(--color-focus);
		outline-offset: 2px;
	}

	/* Ensure it's visible on keyboard navigation */
	.skip-link:focus-visible {
		top: 0;
	}

	/* Reduced motion */
	@media (prefers-reduced-motion: reduce) {
		.skip-link {
			transition: none;
		}
	}
</style>
