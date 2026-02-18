import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { isValidLoreKey, resetCard } from '$lib/server/lore';
import { apiBadRequest, apiInternalError } from '$lib/server/api-response';

export const POST: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	const { key } = event.params;

	if (!key || !isValidLoreKey(key)) {
		return apiBadRequest('Invalid lore card key');
	}

	try {
		const result = await resetCard(key);

		if (!result.success) {
			return apiBadRequest(result.error || 'Reset failed');
		}

		return json({ card: result.card });
	} catch (error) {
		console.error('Error resetting lore card:', error);
		return apiInternalError('Failed to reset lore card');
	}
};
