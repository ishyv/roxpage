/**
 * Public API: GET /api/atmosphere
 * 
 * Returns the current atmosphere configuration.
 * No authentication required.
 */

import { json, type RequestEvent } from '@sveltejs/kit';
import { loadAtmosphereConfig } from '$lib/atmosphere/server-adapter';
import { apiInternalError } from '$lib/server/api-response';

export async function GET(event: RequestEvent) {
    try {
        const config = await loadAtmosphereConfig();
        return json(config);
    } catch (error) {
        console.error('Failed to load atmosphere config:', error);
        return apiInternalError('Failed to load atmosphere configuration');
    }
}
