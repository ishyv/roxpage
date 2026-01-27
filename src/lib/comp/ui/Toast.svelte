<script lang="ts" module>
	/**
	 * Toast notification system - module-level store
	 */
	import { prefersReducedMotion } from '$lib/effects/constants';

	export type ToastType = 'info' | 'success' | 'error' | 'neutral';
	export type ToastPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'bottom-center';

	interface ToastData {
		id: string;
		message: string;
		type: ToastType;
		duration: number;
		position: ToastPosition;
	}

	// Global toast state
	let toasts = $state<ToastData[]>([]);

	export function showToast(
		message: string,
		options: {
			type?: ToastType;
			duration?: number;
			position?: ToastPosition;
		} = {}
	): string {
		const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
		const toast: ToastData = {
			id,
			message,
			type: options.type ?? 'neutral',
			duration: options.duration ?? 4000,
			position: options.position ?? 'bottom-right'
		};
		toasts = [...toasts, toast];
		
		// Auto-dismiss
		if (toast.duration > 0) {
			setTimeout(() => dismissToast(id), toast.duration);
		}
		
		return id;
	}

	export function dismissToast(id: string) {
		toasts = toasts.filter((t) => t.id !== id);
	}

	// Convenience methods
	export const toast = {
		show: showToast,
		success: (msg: string, opts?: Omit<Parameters<typeof showToast>[1], 'type'>) =>
			showToast(msg, { ...opts, type: 'success' }),
		error: (msg: string, opts?: Omit<Parameters<typeof showToast>[1], 'type'>) =>
			showToast(msg, { ...opts, type: 'error' }),
		info: (msg: string, opts?: Omit<Parameters<typeof showToast>[1], 'type'>) =>
			showToast(msg, { ...opts, type: 'info' }),
		dismiss: dismissToast
	};
</script>

<script lang="ts">
	import { onMount } from 'svelte';

	let reducedMotion = $state(false);

	onMount(() => {
		reducedMotion = prefersReducedMotion();
	});

	// Group toasts by position
	const groupedToasts = $derived(() => {
		const groups: Record<ToastPosition, ToastData[]> = {
			'bottom-right': [],
			'bottom-left': [],
			'top-right': [],
			'top-left': [],
			'bottom-center': []
		};
		for (const toast of toasts) {
			groups[toast.position].push(toast);
		}
		return groups;
	});

	function getToastStyles(type: ToastType): string {
		switch (type) {
			case 'success':
				return '--toast-accent: var(--color-accent-coral); --toast-bg: #f0fdf4; --toast-border: #86efac;';
			case 'error':
				return '--toast-accent: #ef4444; --toast-bg: #fef2f2; --toast-border: #fca5a5;';
			case 'info':
				return '--toast-accent: var(--color-accent-lavender); --toast-bg: #f5f3ff; --toast-border: #ddd6fe;';
			default:
				return '--toast-accent: var(--color-ink-muted); --toast-bg: var(--color-paper); --toast-border: var(--color-border);';
		}
	}
</script>

{#each Object.entries(groupedToasts()) as [position, positionToasts]}
	{#if positionToasts.length > 0}
		<div
			class="toast-container position-{position}"
			role="region"
			aria-live="polite"
			aria-label="Notifications"
		>
			{#each positionToasts as toastItem, i (toastItem.id)}
				<div
					class="toast toast-{toastItem.type}"
					class:reduced-motion={reducedMotion}
					style="{getToastStyles(toastItem.type)} --toast-index: {i};"
					role="status"
				>
					<div class="toast-content">
						<span class="toast-icon" aria-hidden="true">
							{#if toastItem.type === 'success'}✓
							{:else if toastItem.type === 'error'}✕
							{:else if toastItem.type === 'info'}ℹ
							{:else}•{/if}
						</span>
						<span class="toast-message">{toastItem.message}</span>
					</div>
					<button
						class="toast-close"
						onclick={() => dismissToast(toastItem.id)}
						aria-label="Dismiss notification"
					>
						<svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none">
							<path d="M6 18L18 6M6 6l12 12" />
						</svg>
					</button>
					{#if !reducedMotion}
						<div
							class="toast-progress"
							style="animation-duration: {toastItem.duration}ms;"
						></div>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
{/each}

<svelte:window
	on:keydown={(e) => {
		if (e.key === 'Escape' && toasts.length > 0) {
			dismissToast(toasts[toasts.length - 1].id);
		}
	}}
/>

<style>
	.toast-container {
		position: fixed;
		z-index: 9999;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		pointer-events: none;
		padding: 1rem;
	}

	.position-bottom-right {
		bottom: 0;
		right: 0;
	}
	.position-bottom-left {
		bottom: 0;
		left: 0;
	}
	.position-top-right {
		top: 0;
		right: 0;
	}
	.position-top-left {
		top: 0;
		left: 0;
	}
	.position-bottom-center {
		bottom: 0;
		left: 50%;
		transform: translateX(-50%);
	}

	.toast {
		pointer-events: auto;
		display: flex;
		align-items: center;
		gap: 0.625rem;
		padding: 0.75rem 1rem;
		min-width: 280px;
		max-width: 400px;
		background: var(--toast-bg, var(--color-paper));
		border: 1px solid var(--toast-border, var(--color-border));
		border-left: 3px solid var(--toast-accent, var(--color-ink-muted));
		border-radius: 2px;
		box-shadow: var(--shadow-lift, 0 8px 24px rgba(0, 0, 0, 0.1));
		position: relative;
		overflow: hidden;
		animation: toast-in 0.3s var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1)) forwards;
		animation-delay: calc(var(--toast-index, 0) * 50ms);
	}

	.toast-content {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex: 1;
		min-width: 0;
	}

	.toast-icon {
		flex-shrink: 0;
		width: 20px;
		height: 20px;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--toast-accent);
		background: var(--toast-bg);
		border: 1px solid var(--toast-border);
		border-radius: 50%;
	}

	.toast-message {
		font-size: 0.85rem;
		color: var(--color-ink);
		line-height: 1.4;
	}

	.toast-close {
		flex-shrink: 0;
		width: 24px;
		height: 24px;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		background: transparent;
		border: none;
		color: var(--color-ink-muted);
		cursor: pointer;
		border-radius: 2px;
		transition: all 0.15s ease;
		opacity: 0.6;
	}

	.toast-close:hover {
		background: var(--color-paper-dark);
		color: var(--color-ink);
		opacity: 1;
	}

	.toast-close:focus-visible {
		outline: 2px solid var(--color-focus, #93c5fd);
		outline-offset: 2px;
	}

	/* Progress bar */
	.toast-progress {
		position: absolute;
		bottom: 0;
		left: 0;
		height: 2px;
		background: var(--toast-accent);
		opacity: 0.4;
		animation: toast-progress linear forwards;
	}

	@keyframes toast-in {
		from {
			opacity: 0;
			transform: translateY(10px) scale(0.98);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	@keyframes toast-progress {
		from {
			width: 100%;
		}
		to {
			width: 0%;
		}
	}

	/* Reduced motion */
	.toast.reduced-motion {
		animation: none;
	}

	.toast.reduced-motion .toast-progress {
		display: none;
	}

	/* Mobile adjustments */
	@media (max-width: 640px) {
		.toast-container {
			left: 0;
			right: 0;
			padding: 0.75rem;
			align-items: stretch;
		}

		.position-bottom-center {
			transform: none;
		}

		.toast {
			min-width: auto;
			max-width: none;
			width: 100%;
		}
	}

	/* High contrast mode support */
	@media (prefers-contrast: more) {
		.toast {
			border-width: 2px;
		}
	}
</style>
