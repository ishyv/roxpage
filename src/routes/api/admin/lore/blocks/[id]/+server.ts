import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { deleteBlock } from '$lib/server/lore';

export const DELETE: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    const { id } = event.params;

    if (!id) {
        return json({ error: 'Block ID required' }, { status: 400 });
    }

    try {
        const deleted = await deleteBlock(id);

        if (!deleted) {
            return json({ error: 'Block not found' }, { status: 404 });
        }

        return json({ success: true });
    } catch (error) {
        console.error('Error deleting block:', error);
        return json({ error: 'Failed to delete block' }, { status: 500 });
    }
};
