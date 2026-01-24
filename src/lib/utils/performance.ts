/**
 * Performance utilities for optimizing animations and interactions
 * 
 * Key features:
 * - Delta-time normalization for consistent animation across different refresh rates
 * - Visibility-aware animation loops
 * - RAF-throttled event handlers
 */

/**
 * Calculate a delta-time normalized lerp factor.
 * This ensures consistent animation speed regardless of monitor refresh rate.
 * 
 * @param baseFactor - The lerp factor at 60fps (e.g., 0.25)
 * @param deltaMs - Time since last frame in milliseconds
 * @returns Normalized lerp factor
 */
export function normalizedLerpFactor(baseFactor: number, deltaMs: number): number {
    // Base our calculations on 60fps (16.67ms per frame)
    const baseFrameTime = 16.67;
    // Clamp delta to avoid crazy values from tab switching
    const clampedDelta = Math.min(deltaMs, 100);
    // Calculate how many "60fps frames" worth of time has passed
    const frameCount = clampedDelta / baseFrameTime;
    // Apply the lerp factor for that many frames
    // Using exponential decay: factor per frame ^ number of frames
    return 1 - Math.pow(1 - baseFactor, frameCount);
}

/**
 * Linear interpolation function
 */
export function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

/**
 * Check if the document is currently visible
 */
export function isDocumentVisible(): boolean {
    if (typeof document === 'undefined') return true;
    return document.visibilityState !== 'hidden';
}

/**
 * Create a visibility-aware animation loop that pauses when tab is hidden
 * 
 * @param callback - Function to call each frame, receives deltaMs
 * @returns Object with start/stop methods
 */
export function createVisibilityAwareLoop(
    callback: (deltaMs: number) => void
): { start: () => void; stop: () => void; isRunning: () => boolean } {
    let rafId: number | null = null;
    let lastTime = 0;
    let running = false;
    let paused = false;

    function handleVisibilityChange() {
        if (document.visibilityState === 'hidden') {
            paused = true;
        } else {
            paused = false;
            // Reset lastTime to avoid huge delta spike when resuming
            lastTime = performance.now();
        }
    }

    function loop(currentTime: number) {
        if (!running) return;

        if (!paused) {
            const deltaMs = lastTime > 0 ? currentTime - lastTime : 16.67;
            callback(Math.min(deltaMs, 100)); // Cap at 100ms
        }
        lastTime = currentTime;

        rafId = requestAnimationFrame(loop);
    }

    return {
        start() {
            if (running) return;
            running = true;
            lastTime = performance.now();
            document.addEventListener('visibilitychange', handleVisibilityChange);
            rafId = requestAnimationFrame(loop);
        },
        stop() {
            running = false;
            if (rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        },
        isRunning() {
            return running && !paused;
        }
    };
}

/**
 * Create a RAF-throttled version of an event handler.
 * Only one call per animation frame will be processed.
 */
export function rafThrottle<T extends (...args: any[]) => void>(fn: T): T {
    let rafId: number | null = null;
    let lastArgs: Parameters<T> | null = null;

    const throttled = (...args: Parameters<T>) => {
        lastArgs = args;
        if (rafId === null) {
            rafId = requestAnimationFrame(() => {
                rafId = null;
                if (lastArgs) {
                    fn(...lastArgs);
                }
            });
        }
    };

    return throttled as T;
}

/**
 * Check if user prefers reduced motion
 */
export function prefersReducedMotion(): boolean {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Check if device supports fine pointer (mouse vs touch)
 */
export function hasFinePointer(): boolean {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}
