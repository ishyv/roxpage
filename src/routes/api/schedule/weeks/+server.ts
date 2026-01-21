import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { requireAdminAuth } from '$lib/server/auth';
import { listWeeks, createWeek } from '$lib/server/schedules';

export const GET: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const weeks = await listWeeks();
        return json(weeks);
    } catch (error) {
        console.error('Error listing weeks:', error);
        return json({ error: 'Internal server error' }, { status: 500 });
    }
};

/**
 * Check if a YYYY-MM-DD date string is a Monday (UTC-safe).
 */
function isMondayUTC(isoString: string): boolean {
    const match = isoString.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return false;
    const [, year, month, day] = match;
    const date = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
    return date.getUTCDay() === 1; // 1 = Monday
}

export const POST: RequestHandler = async (event) => {
    const authError = requireAdminAuth(event);
    if (authError) return authError;

    try {
        const body = await event.request.json();
        
        const { weekStartISO, timezone, cloneFromLatest } = body;
        
        if (!weekStartISO || typeof weekStartISO !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(weekStartISO)) {
            return json({ error: 'weekStartISO is required (YYYY-MM-DD)' }, { status: 400 });
        }
        
        if (!isMondayUTC(weekStartISO)) {
            return json({ error: `weekStartISO must be a Monday (${weekStartISO})` }, { status: 400 });
        }
        
        if (!timezone || typeof timezone !== 'string') {
            return json({ error: 'timezone is required' }, { status: 400 });
        }

        const schedule = await createWeek({
            weekStartISO,
            timezone,
            cloneFromLatest: !!cloneFromLatest
        });

        return json(schedule, { status: 201 });
    } catch (error: any) {
        if (error?.code === 11000) {
            return json({ error: 'A schedule for this week already exists' }, { status: 409 });
        }
        console.error('Error creating week:', error);
        return json({ error: 'Internal server error' }, { status: 500 });
    }
};
