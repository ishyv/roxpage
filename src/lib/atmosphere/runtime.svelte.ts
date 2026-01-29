/**
 * Atmosphere Runtime Store
 * 
 * Client-side reactive store for atmosphere configuration.
 * Supports live updates via BroadcastChannel for cross-tab synchronization.
 */

import { ATMOSPHERE_DEFAULTS, sanitizeConfig, type AtmosphereConfig } from './registry';

class AtmosphereRuntime {
    #config = $state<AtmosphereConfig>({ ...ATMOSPHERE_DEFAULTS });
    #channel: BroadcastChannel | null = null;
    #isAdmin = $state(false);

    constructor() {
        // Initialize BroadcastChannel for cross-tab communication
        if (typeof BroadcastChannel !== 'undefined') {
            this.#channel = new BroadcastChannel('atmosphere_updates');
            this.#channel.onmessage = (event) => {
                if (event.data?.type === 'atmosphere_patch') {
                    this.applyPatch(event.data.patch, false); // Don't re-broadcast
                }
            };
        }
    }

    /**
     * Get the current config (reactive)
     */
    get config(): AtmosphereConfig {
        return this.#config;
    }

    /**
     * Mark this instance as admin (to avoid spamming toasts)
     */
    setAdminMode(isAdmin: boolean) {
        this.#isAdmin = isAdmin;
    }

    get isAdmin(): boolean {
        return this.#isAdmin;
    }

    /**
     * Merge a partial config patch into the current config.
     * Validates and sanitizes before applying.
     * 
     * @param patch - Partial config to merge
     * @param broadcast - Whether to broadcast to other tabs via BroadcastChannel
     */
    applyPatch(patch: Partial<Record<string, any>>, broadcast = true) {
        const sanitized = sanitizeConfig(patch);
        this.#config = { ...this.#config, ...sanitized };

        // Broadcast to other tabs
        if (broadcast && this.#channel) {
            this.#channel.postMessage({
                type: 'atmosphere_patch',
                patch: sanitized,
            });
        }

        // Apply CSS variables for certain properties
        this.#applyCssVars();
    }

    /**
     * Replace the entire config with a new one (used when loading from server).
     * 
     * @param newConfig - Full config object
     * @param broadcast - Whether to broadcast to other tabs
     */
    replaceConfig(newConfig: Partial<AtmosphereConfig>, broadcast = false) {
        const sanitized = sanitizeConfig(newConfig);
        this.#config = { ...ATMOSPHERE_DEFAULTS, ...sanitized };

        if (broadcast && this.#channel) {
            this.#channel.postMessage({
                type: 'atmosphere_patch',
                patch: sanitized,
            });
        }

        this.#applyCssVars();
    }

    /**
     * Reset to defaults
     */
    resetToDefaults(broadcast = true) {
        this.#config = { ...ATMOSPHERE_DEFAULTS };

        if (broadcast && this.#channel) {
            this.#channel.postMessage({
                type: 'atmosphere_patch',
                patch: ATMOSPHERE_DEFAULTS,
            });
        }

        this.#applyCssVars();
    }

    /**
     * Apply certain config values as CSS custom properties for easy consumption.
     */
    #applyCssVars() {
        if (typeof document === 'undefined') return;

        const root = document.documentElement;

        // Opacities
        root.style.setProperty('--atmo-grain-opacity', String(this.#config.GRAIN_OPACITY));
        root.style.setProperty('--atmo-quote-opacity', String(this.#config.QUOTE_OPACITY));
        root.style.setProperty('--atmo-page-shadow-intensity', String(this.#config.PAGE_SHADOW_INTENSITY));
        root.style.setProperty('--atmo-page-turn-opacity', String(this.#config.PAGE_TURN_OPACITY));

        // Durations
        root.style.setProperty('--atmo-grain-drift-speed', this.#config.GRAIN_DRIFT_SPEED);
        root.style.setProperty('--atmo-page-turn-duration', `${this.#config.PAGE_TURN_DURATION}s`);

        // Distances
        root.style.setProperty('--atmo-grain-drift-distance', this.#config.GRAIN_DRIFT_DISTANCE);
        root.style.setProperty('--atmo-quote-font-size', this.#config.QUOTE_FONT_SIZE);
    }

    /**
     * Clean up resources
     */
    destroy() {
        this.#channel?.close();
    }
}

// Singleton instance
export const atmosphereRuntime = new AtmosphereRuntime();
