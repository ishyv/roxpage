/**
 * Scroll State Manager
 * 
 * Saves and restores scroll positions across in-app navigation.
 * Works with both browser back/forward and goto() navigation.
 * 
 * Usage:
 * 1. Import and call setupScrollManager() in root +layout.svelte
 * 2. For "back to home" links, use goto('/', { state: { restoreScroll: true } })
 */

import { browser } from '$app/environment';
import { beforeNavigate, afterNavigate } from '$app/navigation';
import { get } from 'svelte/store';
import { page } from '$app/stores';

const STORAGE_KEY_PREFIX = 'scroll_';
const MAX_STORED_PAGES = 20;

/**
 * Check if user prefers reduced motion (affects scroll behavior)
 */
function prefersReducedMotion(): boolean {
    if (!browser) return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Generate a storage key for a given path
 */
function getStorageKey(pathname: string): string {
    return `${STORAGE_KEY_PREFIX}${pathname}`;
}

/**
 * Save current scroll position for a path
 */
function saveScrollPosition(pathname: string): void {
    if (!browser) return;

    try {
        const scrollY = window.scrollY;
        const key = getStorageKey(pathname);

        // Get existing scroll data
        const existingData = sessionStorage.getItem('scroll_positions');
        const positions: Record<string, number> = existingData ? JSON.parse(existingData) : {};

        // Add/update this page's position
        positions[pathname] = scrollY;

        // Limit stored pages to prevent storage bloat
        const keys = Object.keys(positions);
        if (keys.length > MAX_STORED_PAGES) {
            // Remove oldest entries (first keys added)
            const keysToRemove = keys.slice(0, keys.length - MAX_STORED_PAGES);
            keysToRemove.forEach(k => delete positions[k]);
        }

        sessionStorage.setItem('scroll_positions', JSON.stringify(positions));
    } catch (e) {
        // Storage might be full or disabled, fail silently
        console.warn('[scroll-manager] Failed to save scroll position:', e);
    }
}

/**
 * Get saved scroll position for a path
 */
function getSavedScrollPosition(pathname: string): number | null {
    if (!browser) return null;

    try {
        const existingData = sessionStorage.getItem('scroll_positions');
        if (!existingData) return null;

        const positions: Record<string, number> = JSON.parse(existingData);
        return positions[pathname] ?? null;
    } catch (e) {
        return null;
    }
}

/**
 * Restore scroll position for current page
 */
function restoreScrollPosition(pathname: string): void {
    if (!browser) return;

    const savedPosition = getSavedScrollPosition(pathname);
    if (savedPosition === null) return;

    // Use requestAnimationFrame to ensure DOM is ready
    requestAnimationFrame(() => {
        // Double RAF for more reliable timing after navigation
        requestAnimationFrame(() => {
            window.scrollTo({
                top: savedPosition,
                behavior: prefersReducedMotion() ? 'instant' : 'instant', // Always instant for restore
            });
        });
    });
}

/**
 * Setup scroll manager hooks
 * 
 * Call this in your root +layout.svelte's <script> block.
 * 
 * @example
 * ```svelte
 * <script>
 *   import { setupScrollManager } from '$lib/ux/scroll/scroll-manager';
 *   setupScrollManager();
 * </script>
 * ```
 */
export function setupScrollManager(): void {
    if (!browser) return;

    // Save scroll position before navigating away
    beforeNavigate((navigation) => {
        if (navigation.from?.url) {
            const pathname = navigation.from.url.pathname;
            saveScrollPosition(pathname);
        }
    });

    // Restore scroll position after navigation
    afterNavigate((navigation) => {
        const toUrl = navigation.to?.url;
        if (!toUrl) return;

        const pathname = toUrl.pathname;
        const hash = toUrl.hash;

        // Don't restore scroll if navigating to a hash anchor
        if (hash) {
            return;
        }

        // Check if this navigation requests scroll restore
        // This handles:
        // 1. Browser back/forward (popstate)
        // 2. goto() with { state: { restoreScroll: true } }
        const pageState = get(page);
        const shouldRestore =
            navigation.type === 'popstate' ||
            (pageState.state as { restoreScroll?: boolean })?.restoreScroll === true;

        if (shouldRestore) {
            restoreScrollPosition(pathname);
        }
    });
}

/**
 * Manually save scroll position for current page
 * Useful when you need to save position outside of navigation
 */
export function saveCurrentScrollPosition(): void {
    if (!browser) return;
    saveScrollPosition(window.location.pathname);
}

/**
 * Clear all saved scroll positions
 */
export function clearScrollPositions(): void {
    if (!browser) return;
    sessionStorage.removeItem('scroll_positions');
}
