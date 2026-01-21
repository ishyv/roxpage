import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const SESSION_COOKIE_NAME = 'rox_admin_session';
const SESSION_SECRET = process.env.SESSION_SECRET || 'fallback-dev-secret-change-in-prod';

// Verify signed session token
function verifySession(signedSession: string): boolean {
    const parts = signedSession.split('.');
    if (parts.length !== 2) return false;
    
    const [sessionToken, signature] = parts;
    const hmac = crypto.createHmac('sha256', SESSION_SECRET);
    hmac.update(sessionToken);
    const expectedSignature = hmac.digest('hex');
    
    // Timing-safe comparison
    try {
        return crypto.timingSafeEqual(
            Buffer.from(signature, 'hex'),
            Buffer.from(expectedSignature, 'hex')
        );
    } catch {
        return false;
    }
}

export const GET: RequestHandler = async ({ cookies }) => {
    const session = cookies.get(SESSION_COOKIE_NAME);
    
    if (!session) {
        return json({ authenticated: false }, { status: 401 });
    }
    
    if (!verifySession(session)) {
        cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
        return json({ authenticated: false, error: 'Invalid session' }, { status: 401 });
    }
    
    return json({ authenticated: true });
};
