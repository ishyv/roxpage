import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

const SESSION_COOKIE_NAME = 'rox_admin_session';

export const POST: RequestHandler = async ({ cookies }) => {
    cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
    return json({ success: true });
};
