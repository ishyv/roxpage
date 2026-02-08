/**
 * Performance utilities for optimizing animations and interactions
 * 
 * Key features:
 * - Delta-time normalization for consistent animation across different refresh rates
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
