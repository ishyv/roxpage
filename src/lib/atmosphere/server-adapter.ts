/**
 * Atmosphere Server Adapter
 * 
 * Server-side persistence layer for atmosphere configuration.
 * Uses environment variable for storage path.
 */

import { readFile, writeFile, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import { ATMOSPHERE_DEFAULTS, sanitizeConfig, type AtmosphereConfig } from './registry';

const STORAGE_PATH = process.env.ATMOSPHERE_CONFIG_PATH || '.data/atmosphere.json';

/**
 * Load atmosphere config from disk.
 * Returns defaults if file doesn't exist or is corrupted.
 */
export async function loadAtmosphereConfig(): Promise<AtmosphereConfig> {
    try {
        const raw = await readFile(STORAGE_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        const sanitized = sanitizeConfig(parsed);
        return { ...ATMOSPHERE_DEFAULTS, ...sanitized };
    } catch (error) {
        // File doesn't exist or is corrupted, return defaults
        console.log('Using default atmosphere config (file not found or invalid)');
        return { ...ATMOSPHERE_DEFAULTS };
    }
}

/**
 * Save atmosphere config to disk.
 * 
 * @param patch - Partial config to merge with existing config
 * @returns The new full config after merge
 */
export async function saveAtmosphereConfig(
    patch: Partial<AtmosphereConfig>
): Promise<AtmosphereConfig> {
    // Load current config
    const current = await loadAtmosphereConfig();

    // Merge & sanitize
    const sanitized = sanitizeConfig(patch);
    const newConfig = { ...current, ...sanitized };

    // Ensure directory exists
    await mkdir(dirname(STORAGE_PATH), { recursive: true });

    // Write to disk
    await writeFile(STORAGE_PATH, JSON.stringify(newConfig, null, 2), 'utf-8');

    return newConfig;
}

/**
 * Reset config to defaults on disk.
 */
export async function resetAtmosphereConfig(): Promise<AtmosphereConfig> {
    const defaults = { ...ATMOSPHERE_DEFAULTS };

    // Ensure directory exists
    await mkdir(dirname(STORAGE_PATH), { recursive: true });

    // Write defaults to disk
    await writeFile(STORAGE_PATH, JSON.stringify(defaults, null, 2), 'utf-8');

    return defaults;
}
