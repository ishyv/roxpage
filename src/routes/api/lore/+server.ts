import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getAllCards } from '$lib/server/lore';

export const GET: RequestHandler = async () => {
    try {
        const cards = await getAllCards();
        return json({ cards });
    } catch (error) {
        console.error('Error fetching lore cards:', error);
        return json({ error: 'Failed to fetch lore cards' }, { status: 500 });
    }
};
