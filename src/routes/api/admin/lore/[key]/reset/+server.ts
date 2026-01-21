import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { isValidLoreKey, resetCard } from '$lib/server/lore';

export const POST: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    const { key } = event.params;

    if (!key || !isValidLoreKey(key)) {
        return json({ error: 'Invalid lore card key' }, { status: 400 });
    }

    try {
        const result = await resetCard(key);

        if (!result.success) {
            return json({ error: result.error }, { status: 400 });
        }

        return json({ card: result.card });
    } catch (error) {
        console.error('Error resetting lore card:', error);
        return json({ error: 'Failed to reset lore card' }, { status: 500 });
    }
};
