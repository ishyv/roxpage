/**
 * Admin API: GET/PUT/DELETE /api/admin/atmosphere
 * 
 * Admin-authenticated endpoints for managing atmosphere configuration.
 */

import { json, type RequestEvent } from '@sveltejs/kit';
import { requireAdminAuth } from '$lib/server/auth';
import {
    loadAtmosphereConfig,
    saveAtmosphereConfig,
    resetAtmosphereConfig,
} from '$lib/atmosphere/server-adapter';

/**
 * GET: Fetch current atmosphere config
 */
export async function GET(event: RequestEvent) {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const config = await loadAtmosphereConfig();
        return json(config);
    } catch (error) {
        console.error('Failed to load atmosphere config:', error);
        return json(
            { error: 'Failed to load atmosphere configuration' },
            { status: 500 }
        );
    }
}

/**
 * PUT: Update atmosphere config (partial patch)
 */
export async function PUT(event: RequestEvent) {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	let patch: unknown;
	try {
		patch = await event.request.json();
	} catch {
		return json({ error: 'Invalid JSON request body' }, { status: 400 });
	}

	if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
		return json({ error: 'Request body must be an object' }, { status: 400 });
	}

	try {
		const newConfig = await saveAtmosphereConfig(patch);
		return json(newConfig);
	} catch (error) {
		console.error('Failed to save atmosphere config:', error);
		return json({ error: 'Failed to save atmosphere configuration' }, { status: 500 });
	}
}

/**
 * DELETE: Reset to defaults
 */
export async function DELETE(event: RequestEvent) {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const defaults = await resetAtmosphereConfig();
        return json(defaults);
    } catch (error) {
        console.error('Failed to reset atmosphere config:', error);
        return json(
            { error: 'Failed to reset atmosphere configuration' },
            { status: 500 }
        );
    }
}
