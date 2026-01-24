/**
 * Shared scroll progress state and logic
 * 
 * Provides reactive scroll progress tracking (0-100%).
 * Single scroll listener shared across all components.
 */

// Shared reactive state
export const scrollProgressState = $state({
    /** Current scroll progress as percentage (0-100) */
    progress: 0,
    /** Whether the listener is initialized */
    initialized: false,
});

let scrollHandler: (() => void) | null = null;

/**
 * Initialize the scroll progress listener
 * Call once on app mount (e.g., in layout)
 */
export function initScrollProgress(): void {
    if (typeof window === 'undefined') return;
    if (scrollProgressState.initialized) return;

    scrollHandler = () => {
        const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;

        if (height > 0) {
            scrollProgressState.progress = (winScroll / height) * 100;
        } else {
            scrollProgressState.progress = 0;
        }
    };

    window.addEventListener('scroll', scrollHandler, { passive: true });

    // Initialize with current scroll position
    scrollHandler();

    scrollProgressState.initialized = true;
}

/**
 * Clean up the scroll progress listener
 */
export function destroyScrollProgress(): void {
    if (scrollHandler) {
        window.removeEventListener('scroll', scrollHandler);
        scrollHandler = null;
        scrollProgressState.initialized = false;
        scrollProgressState.progress = 0;
    }
}
