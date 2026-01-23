/**
 * View Transitions Utility
 * 
 * Provides seamless page transitions using the View Transitions API.
 * Respects prefers-reduced-motion and handles fallbacks gracefully.
 * 
 * Usage: Call setupViewTransitions() in root +layout.svelte
 */

import { onNavigate } from '$app/navigation';
import { browser } from '$app/environment';

/**
 * Check if user prefers reduced motion
 */
export function prefersReducedMotion(): boolean {
    if (!browser) return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Check if View Transitions API is supported
 */
export function supportsViewTransitions(): boolean {
    if (!browser) return false;
    return 'startViewTransition' in document;
}

/**
 * Setup view transitions for SvelteKit navigation
 * 
 * Call this in your root +layout.svelte's <script> block.
 * It hooks into onNavigate to wrap navigation in view transitions.
 * 
 * @example
 * ```svelte
 * <script>
 *   import { setupViewTransitions } from '$lib/ux/view-transitions';
 *   setupViewTransitions();
 * </script>
 * ```
 */
export function setupViewTransitions(): void {
    if (!browser) return;

    onNavigate((navigation) => {
        // Skip view transitions if:
        // 1. User prefers reduced motion
        // 2. View Transitions API not supported
        // 3. Same-page navigation (hash changes)
        if (prefersReducedMotion() || !supportsViewTransitions()) {
            return;
        }

        // Check if this is same-page anchor navigation
        const fromPath = navigation.from?.url.pathname;
        const toPath = navigation.to?.url.pathname;

        if (fromPath === toPath) {
            // Same page, just hash change - skip view transition
            return;
        }

        return new Promise<void>((resolve) => {
            // View Transitions API type
            type ViewTransitionDocument = Document & {
                startViewTransition: (callback: () => Promise<void>) => { finished: Promise<void> };
            };

            const viewDoc = document as ViewTransitionDocument;
            const transition = viewDoc.startViewTransition(async () => {
                // Resolve immediately to let SvelteKit proceed with navigation
                resolve();
                // Wait for the navigation to complete
                await navigation.complete;
            });

            // Handle transition errors gracefully
            transition.finished.catch(() => {
                // Transition was skipped or failed, that's okay
            });
        });
    });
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
