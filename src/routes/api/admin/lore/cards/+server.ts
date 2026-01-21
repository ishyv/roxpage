import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { getAllCardsAdmin } from '$lib/server/lore';

export const GET: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const cards = await getAllCardsAdmin();
        return json({ cards });
    } catch (error) {
        console.error('Error fetching lore cards:', error);
        return json({ error: 'Failed to fetch lore cards' }, { status: 500 });
    }
};
