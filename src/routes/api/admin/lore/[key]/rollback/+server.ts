import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { isValidLoreKey, rollbackCard } from '$lib/server/lore';

export const POST: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    const { key } = event.params;

    if (!key || !isValidLoreKey(key)) {
        return json({ error: 'Invalid lore card key' }, { status: 400 });
    }

    let body: { historyIndex?: number };
    try {
        body = await event.request.json();
    } catch {
        return json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    if (typeof body.historyIndex !== 'number' || body.historyIndex < 0) {
        return json({ error: 'Invalid historyIndex' }, { status: 400 });
    }

    try {
        const result = await rollbackCard(key, body.historyIndex);

        if (!result.success) {
            return json({ error: result.error }, { status: 400 });
        }

        return json({ card: result.card });
    } catch (error) {
        console.error('Error rolling back lore card:', error);
        return json({ error: 'Failed to rollback lore card' }, { status: 500 });
    }
};
