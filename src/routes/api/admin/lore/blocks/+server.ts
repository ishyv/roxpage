import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { getAllBlocks, createBlock } from '$lib/server/lore';
import { apiBadRequest, apiInternalError, apiInvalidJson } from '$lib/server/api-response';

export const GET: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	try {
		const blocks = await getAllBlocks();
		return json({ blocks });
	} catch (error) {
		console.error('Error fetching lore blocks:', error);
		return apiInternalError('Failed to fetch blocks');
	}
};

export const POST: RequestHandler = async (event) => {
	const authError = requireAdminAuth(event);
	if (authError) return authError;

	let body: { editorId?: string; ipHash?: string; reason?: string; expiresAt?: string };
	try {
		body = await event.request.json();
	} catch {
		return apiInvalidJson();
	}

	const { editorId, ipHash, reason, expiresAt } = body;

	if (!editorId && !ipHash) {
		return apiBadRequest('Must specify editorId or ipHash');
	}

	let expiresAtDate: Date | undefined;
	if (expiresAt) {
		expiresAtDate = new Date(expiresAt);
		if (isNaN(expiresAtDate.getTime())) {
			return apiBadRequest('Invalid expiresAt date');
		}
	}

	try {
		const block = await createBlock(editorId, ipHash, reason, expiresAtDate);
		return json({ block }, { status: 201 });
	} catch (error) {
		console.error('Error creating block:', error);
		return apiInternalError('Failed to create block');
	}
};
