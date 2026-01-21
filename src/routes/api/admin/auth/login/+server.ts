import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const ADMIN_TOKEN = process.env.ADMIN_TOKEN;
const SESSION_COOKIE_NAME = 'rox_admin_session';
const SESSION_SECRET = process.env.SESSION_SECRET || 'fallback-dev-secret-change-in-prod';

// Generate a secure session token
function generateSessionToken(): string {
    return crypto.randomBytes(32).toString('hex');
}

// Sign session token with HMAC to prevent tampering
function signSession(sessionToken: string): string {
    const hmac = crypto.createHmac('sha256', SESSION_SECRET);
    hmac.update(sessionToken);
    return `${sessionToken}.${hmac.digest('hex')}`;
}

export const POST: RequestHandler = async ({ request, cookies }) => {
    if (!ADMIN_TOKEN) {
        console.error('ADMIN_TOKEN environment variable is not set');
        return json({ error: 'Server misconfiguration' }, { status: 500 });
    }

    try {
        const body = await request.json();
        const { token } = body;

        if (!token || typeof token !== 'string') {
            return json({ error: 'Token is required' }, { status: 400 });
        }

        if (token !== ADMIN_TOKEN) {
            return json({ error: 'Invalid token' }, { status: 401 });
        }

        // Generate and sign session token
        const sessionToken = generateSessionToken();
        const signedSession = signSession(sessionToken);

        // Set httpOnly cookie (valid for 24 hours)
        cookies.set(SESSION_COOKIE_NAME, signedSession, {
            path: '/',
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 60 * 60 * 24 // 24 hours
        });

        return json({ success: true });
    } catch (error) {
        console.error('Login error:', error);
        return json({ error: 'Invalid request' }, { status: 400 });
    }
};
