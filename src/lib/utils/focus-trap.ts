/**
 * Focus trap utility for modals and dialogs
 * - Traps keyboard focus within an element
 * - Returns focus to trigger on close
 * - Handles Tab and Shift+Tab navigation
 */

export interface FocusTrapOptions {
	// Element to trap focus within
	container: HTMLElement;
	// Element to return focus to on deactivate (defaults to previously focused)
	returnFocusTo?: HTMLElement | null;
	// Initial element to focus when activated
	initialFocus?: HTMLElement | null;
	// Callback when Escape is pressed
	onEscape?: () => void;
}

export interface FocusTrap {
	activate: () => void;
	deactivate: () => void;
	destroy: () => void;
}

const FOCUSABLE_SELECTORS = [
	'a[href]',
	'button:not([disabled])',
	'input:not([disabled])',
	'select:not([disabled])',
	'textarea:not([disabled])',
	'[tabindex]:not([tabindex="-1"])',
	'[contenteditable]'
].join(', ');

export function createFocusTrap(options: FocusTrapOptions): FocusTrap {
	const { container, returnFocusTo, initialFocus, onEscape } = options;
	let previouslyFocused: Element | null = null;
	let isActive = false;

	function getFocusableElements(): HTMLElement[] {
		const elements = Array.from(container.querySelectorAll(FOCUSABLE_SELECTORS));
		return elements.filter((el): el is HTMLElement => {
			// Filter out hidden elements
			const style = window.getComputedStyle(el);
			return style.display !== 'none' && style.visibility !== 'hidden';
		});
	}

	function handleKeyDown(e: KeyboardEvent) {
		if (!isActive) return;

		if (e.key === 'Escape' && onEscape) {
			e.preventDefault();
			onEscape();
			return;
		}

		if (e.key !== 'Tab') return;

		const focusable = getFocusableElements();
		if (focusable.length === 0) {
			e.preventDefault();
			return;
		}

		const first = focusable[0];
		const last = focusable[focusable.length - 1];
		const active = document.activeElement;

		// Shift+Tab on first element -> wrap to last
		if (e.shiftKey) {
			if (active === first || !container.contains(active)) {
				e.preventDefault();
				last.focus();
			}
		} else {
			// Tab on last element -> wrap to first
			if (active === last) {
				e.preventDefault();
				first.focus();
			}
		}
	}

	function handleFocusIn(e: FocusEvent) {
		if (!isActive) return;
		// If focus moves outside container, pull it back
		if (!container.contains(e.target as Node)) {
			const focusable = getFocusableElements();
			if (focusable.length > 0) {
				focusable[0].focus();
			}
		}
	}

	function activate() {
		if (isActive) return;
		isActive = true;
		previouslyFocused = document.activeElement;

		// Focus initial element or first focusable
		tick().then(() => {
			if (initialFocus) {
				initialFocus.focus();
			} else {
				const focusable = getFocusableElements();
				if (focusable.length > 0) {
					focusable[0].focus();
				}
			}
		});

		document.addEventListener('keydown', handleKeyDown);
		document.addEventListener('focusin', handleFocusIn);
	}

	function deactivate() {
		if (!isActive) return;
		isActive = false;

		document.removeEventListener('keydown', handleKeyDown);
		document.removeEventListener('focusin', handleFocusIn);

		// Return focus
		const target = returnFocusTo || (previouslyFocused as HTMLElement);
		if (target && target.focus) {
			target.focus();
		}
	}

	function destroy() {
		deactivate();
	}

	// Helper for Svelte tick
	async function tick() {
		return new Promise<void>(resolve => setTimeout(resolve, 0));
	}

	return { activate, deactivate, destroy };
}

/**
 * Svelte action for focus trap
 * Usage: <div use:focusTrap={{ onEscape: () => open = false }}>
 */
export function focusTrap(
	node: HTMLElement,
	options: Omit<FocusTrapOptions, 'container'> & { active?: boolean }
) {
	let trap = createFocusTrap({
		container: node,
		...options
	});

	if (options.active !== false) {
		trap.activate();
	}

	return {
		update(newOptions: typeof options) {
			trap.destroy();
			trap = createFocusTrap({
				container: node,
				...newOptions
			});
			if (newOptions.active !== false) {
				trap.activate();
			}
		},
		destroy() {
			trap.destroy();
		}
	};
}
