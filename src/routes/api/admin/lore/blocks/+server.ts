import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { getAllBlocks, createBlock } from '$lib/server/lore';

export const GET: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const blocks = await getAllBlocks();
        return json({ blocks });
    } catch (error) {
        console.error('Error fetching lore blocks:', error);
        return json({ error: 'Failed to fetch blocks' }, { status: 500 });
    }
};

export const POST: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    let body: { editorId?: string; ipHash?: string; reason?: string; expiresAt?: string };
    try {
        body = await event.request.json();
    } catch {
        return json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const { editorId, ipHash, reason, expiresAt } = body;

    if (!editorId && !ipHash) {
        return json({ error: 'Must specify editorId or ipHash' }, { status: 400 });
    }

    let expiresAtDate: Date | undefined;
    if (expiresAt) {
        expiresAtDate = new Date(expiresAt);
        if (isNaN(expiresAtDate.getTime())) {
            return json({ error: 'Invalid expiresAt date' }, { status: 400 });
        }
    }

    try {
        const block = await createBlock(editorId, ipHash, reason, expiresAtDate);
        return json({ block }, { status: 201 });
    } catch (error) {
        console.error('Error creating block:', error);
        return json({ error: 'Failed to create block' }, { status: 500 });
    }
};
