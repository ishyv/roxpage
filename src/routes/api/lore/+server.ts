import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getAllCards } from '$lib/server/lore';
import { apiInternalError } from '$lib/server/api-response';

export const GET: RequestHandler = async () => {
	try {
		const cards = await getAllCards();
		return json({ cards });
	} catch (error) {
		console.error('Error fetching lore cards:', error);
		return apiInternalError('Failed to fetch lore cards');
	}
};
