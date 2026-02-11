<script lang="ts">
	/**
	 * Keyboard shortcuts helper modal
	 * - Press '?' to open
	 * - Theme-matched styling
	 * - Reduced motion support
	 */
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import { focusTrap } from '$lib/utils/focus-trap';
	import { prefersReducedMotion } from '$lib/utils/defer';

	interface Shortcut {
		key: string;
		description: string;
		context?: string;
	}

	const SHORTCUTS: Shortcut[] = [
		{ key: '?', description: 'Show this help', context: 'Global' },
		{ key: 'Esc', description: 'Close modal / Dismiss toast', context: 'Global' },
		{ key: 'F10', description: 'Toggle custom context menu', context: 'Global' },
		{ key: 'Tab', description: 'Navigate between elements', context: 'Global' },
		{ key: 'Shift + Tab', description: 'Navigate backwards', context: 'Global' },
		{ key: 'Enter', description: 'Activate button or link', context: 'Global' },
		{ key: 'Space', description: 'Toggle checkboxes', context: 'Forms' },
	];

	let isOpen = $state(false);
	let reducedMotion = $state(false);
	let modalElement = $state<HTMLElement>();

	onMount(() => {
		if (!browser) return;
		
		reducedMotion = prefersReducedMotion();
		window.addEventListener('keydown', handleGlobalKeydown);
		
		return () => {
			window.removeEventListener('keydown', handleGlobalKeydown);
		};
	});

	function handleGlobalKeydown(e: KeyboardEvent) {
		// Don't trigger if user is typing in an input
		if (
			e.target instanceof HTMLInputElement ||
			e.target instanceof HTMLTextAreaElement ||
			e.target instanceof HTMLSelectElement
		) {
			return;
		}

		if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
			e.preventDefault();
			isOpen = true;
		}
	}

	function closeModal() {
		isOpen = false;
	}

	function handleBackdropClick(e: MouseEvent) {
		if (e.target === e.currentTarget) {
			closeModal();
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			closeModal();
		}
	}

	const groupedShortcuts = $derived(() => {
		const groups: Record<string, Shortcut[]> = {};
		for (const shortcut of SHORTCUTS) {
			const context = shortcut.context || 'General';
			if (!groups[context]) groups[context] = [];
			groups[context].push(shortcut);
		}
		return groups;
	});
</script>

{#if isOpen}
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<div
		class="help-backdrop"
		class:reduced-motion={reducedMotion}
		onclick={handleBackdropClick}
		onkeydown={handleKeydown}
		role="dialog"
		aria-modal="true"
		aria-labelledby="help-title"
		tabindex="-1"
		use:focusTrap={{ onEscape: closeModal }}
	>
		<div
			class="help-modal"
			bind:this={modalElement}
			role="document"
		>
			<header class="help-header">
				<h2 id="help-title" class="help-title font-serif">Keyboard Shortcuts</h2>
				<button
					class="help-close"
					onclick={closeModal}
					aria-label="Close help"
				>
					<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" fill="none">
						<path d="M18 6L6 18M6 6l12 12" />
					</svg>
				</button>
			</header>

			<div class="help-content">
				{#each Object.entries(groupedShortcuts()) as [context, shortcuts]}
					<section class="help-section">
						<h3 class="help-context font-sans">{context}</h3>
						<dl class="help-list">
							{#each shortcuts as shortcut}
								<div class="help-item">
									<dt class="help-key">
										<kbd>{shortcut.key}</kbd>
									</dt>
									<dd class="help-desc font-sans">{shortcut.description}</dd>
								</div>
							{/each}
						</dl>
					</section>
				{/each}
			</div>

			<footer class="help-footer">
				<p class="help-hint font-sans">
					Press <kbd>?</kbd> anytime to show this help
				</p>
			</footer>
		</div>
	</div>
{/if}

<style>
	.help-backdrop {
		position: fixed;
		inset: 0;
		z-index: 10001;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
		background: rgba(0, 0, 0, 0.4);
		backdrop-filter: blur(2px);
		animation: backdrop-in 0.2s ease;
	}

	.help-backdrop.reduced-motion {
		animation: none;
	}

	@keyframes backdrop-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	.help-modal {
		width: 100%;
		max-width: 420px;
		max-height: 80vh;
		background: var(--color-paper);
		border: 1px solid var(--color-border);
		border-radius: 4px;
		box-shadow: var(--shadow-lift);
		display: flex;
		flex-direction: column;
		animation: modal-in 0.25s var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1));
	}

	.help-backdrop.reduced-motion .help-modal {
		animation: none;
	}

	@keyframes modal-in {
		from {
			opacity: 0;
			transform: scale(0.98) translateY(10px);
		}
		to {
			opacity: 1;
			transform: scale(1) translateY(0);
		}
	}

	.help-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 1rem 1.25rem;
		border-bottom: 1px solid var(--color-border);
	}

	.help-title {
		margin: 0;
		font-size: 1.125rem;
		font-weight: 600;
		color: var(--color-ink);
	}

	.help-close {
		width: 32px;
		height: 32px;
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
	}

	.help-close:hover {
		background: var(--color-paper-dark);
		color: var(--color-ink);
	}

	.help-close:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	.help-content {
		flex: 1;
		overflow-y: auto;
		padding: 1rem 1.25rem;
	}

	.help-section {
		margin-bottom: 1.25rem;
	}

	.help-section:last-child {
		margin-bottom: 0;
	}

	.help-context {
		margin: 0 0 0.75rem 0;
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-ink-muted);
	}

	.help-list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.help-item {
		display: flex;
		align-items: baseline;
		gap: 0.75rem;
		padding: 0.5rem 0;
		border-bottom: 1px solid var(--color-border-soft);
	}

	.help-item:last-child {
		border-bottom: none;
	}

	.help-key {
		flex-shrink: 0;
		min-width: 80px;
		margin: 0;
	}

	.help-key kbd {
		display: inline-block;
		padding: 0.25rem 0.5rem;
		font-family: var(--font-family-sans);
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--color-ink);
		background: var(--color-paper-dark);
		border: 1px solid var(--color-border);
		border-radius: 3px;
		box-shadow: 0 1px 0 var(--color-border);
		white-space: nowrap;
	}

	.help-desc {
		margin: 0;
		font-size: 0.85rem;
		color: var(--color-ink-soft);
		line-height: 1.4;
	}

	.help-footer {
		padding: 0.75rem 1.25rem;
		background: var(--color-paper-dark);
		border-top: 1px solid var(--color-border);
		border-radius: 0 0 4px 4px;
	}

	.help-hint {
		margin: 0;
		font-size: 0.75rem;
		color: var(--color-ink-muted);
		text-align: center;
	}

	.help-hint kbd {
		display: inline-block;
		padding: 0.125rem 0.375rem;
		font-family: var(--font-family-sans);
		font-size: 0.7rem;
		font-weight: 600;
		color: var(--color-ink);
		background: var(--color-paper);
		border: 1px solid var(--color-border);
		border-radius: 2px;
	}

	/* Mobile adjustments */
	@media (max-width: 480px) {
		.help-backdrop {
			padding: 0.5rem;
			align-items: flex-end;
		}

		.help-modal {
			max-height: 70vh;
		}

		.help-item {
			flex-direction: column;
			gap: 0.25rem;
		}

		.help-key {
			min-width: auto;
		}
	}
</style>
