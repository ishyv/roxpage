/**
 * Atmosphere Server Adapter
 *
 * Server-side persistence layer for atmosphere configuration.
 * Uses MongoDB singleton storage (serverless-safe).
 */

import { collections } from '$lib/server/db';
import type { AtmosphereDoc } from '$lib/server/atmosphere-types';
import { ATMOSPHERE_DEFAULTS, sanitizeConfig, type AtmosphereConfig } from './registry';

const ACTIVE_ATMOSPHERE_ID: AtmosphereDoc['_id'] = 'active';

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Load atmosphere config from MongoDB.
 * Returns defaults if document doesn't exist or is invalid.
 */
export async function loadAtmosphereConfig(): Promise<AtmosphereConfig> {
	try {
		const col = await collections.siteAtmosphere();
		const doc = await col.findOne({ _id: ACTIVE_ATMOSPHERE_ID } as Pick<AtmosphereDoc, '_id'>);
		if (!doc) {
			return { ...ATMOSPHERE_DEFAULTS };
		}
		if (!isRecord(doc.config)) {
			console.warn('Using default atmosphere config (invalid stored document)');
			return { ...ATMOSPHERE_DEFAULTS };
		}

		const sanitized = sanitizeConfig(doc.config);
		return { ...ATMOSPHERE_DEFAULTS, ...sanitized };
	} catch (error) {
		console.error('Failed to load atmosphere config from database, using defaults:', error);
		return { ...ATMOSPHERE_DEFAULTS };
	}
}

/**
 * Save atmosphere config to MongoDB.
 *
 * @param patch - Partial config to merge with existing config
 * @returns The new full config after merge
 */
export async function saveAtmosphereConfig(patch: Partial<AtmosphereConfig>): Promise<AtmosphereConfig> {
	const current = await loadAtmosphereConfig();
	const safePatch = isRecord(patch) ? patch : {};
	const sanitized = sanitizeConfig(safePatch);
	const newConfig = { ...current, ...sanitized };

	const col = await collections.siteAtmosphere();
	await col.updateOne(
		{ _id: ACTIVE_ATMOSPHERE_ID } as Pick<AtmosphereDoc, '_id'>,
		{
			$set: {
				config: newConfig,
				updatedAt: new Date().toISOString()
			}
		},
		{ upsert: true }
	);

	return newConfig;
}

/**
 * Reset config to defaults and persist to MongoDB.
 */
export async function resetAtmosphereConfig(): Promise<AtmosphereConfig> {
	const defaults = { ...ATMOSPHERE_DEFAULTS };
	const col = await collections.siteAtmosphere();

	await col.updateOne(
		{ _id: ACTIVE_ATMOSPHERE_ID } as Pick<AtmosphereDoc, '_id'>,
		{
			$set: {
				config: defaults,
				updatedAt: new Date().toISOString()
			}
		},
		{ upsert: true }
	);

	return defaults;
}
