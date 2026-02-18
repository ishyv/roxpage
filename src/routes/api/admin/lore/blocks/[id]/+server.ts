import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { deleteBlock } from '$lib/server/lore';
import { apiBadRequest, apiNotFound, apiInternalError } from '$lib/server/api-response';

export const DELETE: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	const { id } = event.params;

	if (!id) {
		return apiBadRequest('Block ID required');
	}

	try {
		const deleted = await deleteBlock(id);

		if (!deleted) {
			return apiNotFound('Block not found');
		}

		return json({ success: true });
	} catch (error) {
		console.error('Error deleting block:', error);
		return apiInternalError('Failed to delete block');
	}
};
