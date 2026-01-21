import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { getWeekById, updateWeek, deleteWeek, validateWeeklyScheduleInput, cloneWeekToDraft } from '$lib/server/schedules';

export const GET: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const { id } = event.params;
        const schedule = await getWeekById(id);
        
        if (!schedule) {
            return json({ error: 'Schedule not found' }, { status: 404 });
        }
        
        return json(schedule);
    } catch (error) {
        console.error('Error fetching week:', error);
        return json({ error: 'Internal server error' }, { status: 500 });
    }
};

export const PUT: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const { id } = event.params;
        const body = await event.request.json();
        
        // Check for allowPublished flag via query param
        const allowPublished = event.url.searchParams.get('allowPublished') === '1';
        
        const validation = await validateWeeklyScheduleInput(body);
        
        if (!validation.valid) {
            console.error('Validation failed for week update:', validation.errors);
            return json({ 
                error: 'Validation failed', 
                details: validation.errors,
                message: validation.errors.length > 0 
                    ? `${validation.errors[0].field}: ${validation.errors[0].message}` 
                    : 'Invalid input'
            }, { status: 400 });
        }

        const result = await updateWeek(id, validation.normalized!, { allowPublished });
        
        if (!result.success) {
            // Return 409 Conflict for published schedule edit attempt without flag
            const status = result.error?.includes('published') ? 409 : 400;
            return json({ error: result.error }, { status });
        }

        return json(result.schedule);
    } catch (error) {
        console.error('Error updating week:', error);
        return json({ error: 'Internal server error' }, { status: 500 });
    }
};

export const POST: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const { id } = event.params;
        const action = event.url.searchParams.get('action');
        
        if (action === 'clone') {
            const result = await cloneWeekToDraft(id);
            
            if (!result.success) {
                return json({ error: result.error }, { status: 400 });
            }
            
            return json(result.schedule, { status: 201 });
        }
        
        return json({ error: 'Invalid action. Use ?action=clone' }, { status: 400 });
    } catch (error) {
        console.error('Error cloning week:', error);
        return json({ error: 'Internal server error' }, { status: 500 });
    }
};

export const DELETE: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const { id } = event.params;
        const result = await deleteWeek(id);
        
        if (!result.success) {
            return json({ error: result.error }, { status: 400 });
        }

        return json({ success: true });
    } catch (error) {
        console.error('Error deleting week:', error);
        return json({ error: 'Internal server error' }, { status: 500 });
    }
};
