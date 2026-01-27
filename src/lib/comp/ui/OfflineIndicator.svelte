<script lang="ts">
	/**
	 * Offline/Online status indicator
	 * - Shows when connection is lost
	 * - Auto-hides when connection restored
	 * - Theme-matched paper aesthetic
	 */
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import { prefersReducedMotion } from '$lib/effects/constants';
	import { toast } from './Toast.svelte';

	let isOnline = $state(true);
	let showIndicator = $state(false);
	let wasOffline = $state(false);
	let reducedMotion = $state(false);

	onMount(() => {
		if (!browser) return;
		
		reducedMotion = prefersReducedMotion();
		isOnline = navigator.onLine;

		const handleOnline = () => {
			isOnline = true;
			wasOffline = true;
			// Show success toast when coming back online
			toast.success('Back online', { duration: 3000 });
			// Keep indicator briefly then hide
			setTimeout(() => {
				showIndicator = false;
				wasOffline = false;
			}, 2000);
		};

		const handleOffline = () => {
			isOnline = false;
			showIndicator = true;
			toast.error('You are offline', { duration: 0 }); // Don't auto-dismiss
		};

		window.addEventListener('online', handleOnline);
		window.addEventListener('offline', handleOffline);

		return () => {
			window.removeEventListener('online', handleOnline);
			window.removeEventListener('offline', handleOffline);
		};
	});

	const statusText = $derived(isOnline ? 'Back online' : 'You are offline');
	const statusIcon = $derived(isOnline ? '🌐' : '⚠');
</script>

{#if showIndicator}
	<div
		class="offline-indicator"
		class:online={isOnline}
		class:was-offline={wasOffline}
		class:reduced-motion={reducedMotion}
		role="status"
		aria-live="polite"
	>
		<span class="indicator-icon" aria-hidden="true">{statusIcon}</span>
		<span class="indicator-text font-sans">{statusText}</span>
		{#if !isOnline}
			<span class="indicator-hint font-sans">Some features may be unavailable</span>
		{/if}
	</div>
{/if}

<style>
	.offline-indicator {
		position: fixed;
		top: 1rem;
		left: 50%;
		transform: translateX(-50%);
		z-index: 10001;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.625rem 1rem;
		background: #fef2f2;
		border: 1px solid #fecaca;
		border-radius: 4px;
		box-shadow: var(--shadow-lift);
		animation: indicator-in 0.3s var(--motion-ease-premium);
	}

	.offline-indicator.online {
		background: #f0fdf4;
		border-color: #86efac;
	}

	.offline-indicator.reduced-motion {
		animation: none;
	}

	@keyframes indicator-in {
		from {
			opacity: 0;
			transform: translateX(-50%) translateY(-10px);
		}
		to {
			opacity: 1;
			transform: translateX(-50%) translateY(0);
		}
	}

	.offline-indicator.was-offline {
		animation: indicator-out 0.3s ease forwards;
		animation-delay: 1.5s;
	}

	.offline-indicator.was-offline.reduced-motion {
		animation: none;
		opacity: 0;
	}

	@keyframes indicator-out {
		to {
			opacity: 0;
			transform: translateX(-50%) translateY(-10px);
		}
	}

	.indicator-icon {
		font-size: 1rem;
	}

	.indicator-text {
		font-size: 0.875rem;
		font-weight: 500;
		color: var(--color-ink);
	}

	.indicator-hint {
		font-size: 0.75rem;
		color: var(--color-ink-muted);
		margin-left: 0.5rem;
		padding-left: 0.5rem;
		border-left: 1px solid var(--color-border);
	}

	/* Mobile adjustments */
	@media (max-width: 480px) {
		.offline-indicator {
			flex-wrap: wrap;
			justify-content: center;
			text-align: center;
			max-width: 90vw;
			padding: 0.5rem 0.875rem;
		}

		.indicator-hint {
			width: 100%;
			margin: 0.25rem 0 0 0;
			padding: 0;
			border: none;
		}
	}
</style>
