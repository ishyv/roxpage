import type { RequestEvent } from '@sveltejs/kit';
import { json } from '@sveltejs/kit';
import dotenv from 'dotenv';
dotenv.config();    

const ADMIN_TOKEN = process.env.ADMIN_TOKEN;

export function requireAdminAuth(event: RequestEvent): Response | null {
    if (!ADMIN_TOKEN) {
        console.error('ADMIN_TOKEN environment variable is not set');
        return json({ error: 'Server misconfiguration' }, { status: 500 });
    }

    const authHeader = event.request.headers.get('Authorization');
    
    if (!authHeader) {
        return json({ error: 'Authorization header required' }, { status: 401 });
    }

    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
        return json({ error: 'Invalid Authorization header format. Use: Bearer <token>' }, { status: 401 });
    }

    const token = match[1];
    if (token !== ADMIN_TOKEN) {
        return json({ error: 'Invalid token' }, { status: 401 });
    }

    return null; // Auth passed
}
