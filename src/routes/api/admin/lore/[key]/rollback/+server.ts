import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { isValidLoreKey, rollbackCard } from '$lib/server/lore';
import { apiBadRequest, apiInternalError, apiInvalidJson } from '$lib/server/api-response';

export const POST: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	const { key } = event.params;

	if (!key || !isValidLoreKey(key)) {
		return apiBadRequest('Invalid lore card key');
	}

	let body: { historyIndex?: number };
	try {
		body = await event.request.json();
	} catch {
		return apiInvalidJson();
	}

	if (typeof body.historyIndex !== 'number' || body.historyIndex < 0) {
		return apiBadRequest('Invalid historyIndex');
	}

	try {
		const result = await rollbackCard(key, body.historyIndex);

		if (!result.success) {
			return apiBadRequest(result.error || 'Rollback failed');
		}

		return json({ card: result.card });
	} catch (error) {
		console.error('Error rolling back lore card:', error);
		return apiInternalError('Failed to rollback lore card');
	}
};
