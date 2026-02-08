/**
 * View Transitions Utility
 * 
 * Helpers for the View Transitions API.
 * Respects prefers-reduced-motion and handles fallbacks gracefully.
 */

import { browser } from '$app/environment';
import { prefersReducedMotion } from '$lib/utils/defer';

/**
 * Check if View Transitions API is supported
 */
export function supportsViewTransitions(): boolean {
    if (!browser) return false;
    return 'startViewTransition' in document;
}

/**
 * Generate stable view-transition-name for a section
 */
export function vtName(sectionId: string): string {
    return `section-${sectionId}`;
}

/**
 * Apply view transition name to an element
 * Use this as a Svelte action or call directly
 * 
 * @param element - DOM element to apply transition name to
 * @param name - View transition name (should match between pages)
 */
export function viewTransitionName(element: HTMLElement, name: string): { destroy: () => void } {
    if (browser && !prefersReducedMotion()) {
        element.style.viewTransitionName = name;
    }

    return {
        destroy() {
            if (browser) {
                element.style.viewTransitionName = '';
            }
        }
    };
}

// Re-export for convenience
export { prefersReducedMotion };
