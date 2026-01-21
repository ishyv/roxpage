import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { publishWeek } from '$lib/server/schedules';

export const POST: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const { id } = event.params;
        const result = await publishWeek(id);
        
        if (!result.success) {
            return json({ error: result.error }, { status: 400 });
        }

        return json({ success: true, message: 'Schedule published' });
    } catch (error) {
        console.error('Error publishing week:', error);
        return json({ error: 'Internal server error' }, { status: 500 });
    }
};
