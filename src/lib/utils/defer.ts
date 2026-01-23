/**
 * Deferred execution utilities for performance optimization
 * Allows deferring non-critical work until after initial page load
 */

/**
 * Defer execution using requestIdleCallback with setTimeout fallback
 * @param callback Function to execute when idle
 * @param timeout Maximum time to wait before forcing execution (ms)
 */
export function deferUntilIdle(callback: () => void, timeout: number = 2000): void {
	if (typeof requestIdleCallback !== 'undefined') {
		requestIdleCallback(callback, { timeout });
	} else {
		// Fallback for browsers that don't support requestIdleCallback
		setTimeout(callback, 1);
	}
}

/**
 * Defer execution until after a delay
 * @param callback Function to execute after delay
 * @param delay Delay in milliseconds
 */
export function deferWithDelay(callback: () => void, delay: number = 100): void {
	setTimeout(callback, delay);
}

/**
 * Check if user prefers reduced motion
 */
export function prefersReducedMotion(): boolean {
	if (typeof window === 'undefined') return false;
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
