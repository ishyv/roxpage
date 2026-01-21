import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
    isValidLoreKey,
    validateLoreEdit,
    hashIp,
    hashUserAgent,
    generateEditorId,
    isBlocked,
    checkAllLimits,
    editCard
} from '$lib/server/lore';

const EDITOR_COOKIE = 'lore_editor_id';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

function getClientIp(request: Request): string {
    // Check common proxy headers
    const forwarded = request.headers.get('x-forwarded-for');
    if (forwarded) {
        return forwarded.split(',')[0].trim();
    }
    const realIp = request.headers.get('x-real-ip');
    if (realIp) {
        return realIp;
    }
    // Vercel-specific
    const vercelIp = request.headers.get('x-vercel-forwarded-for');
    if (vercelIp) {
        return vercelIp.split(',')[0].trim();
    }
    return '127.0.0.1';
}

export const POST: RequestHandler = async (event) => {
    const { key } = event.params;

    // Validate key
    if (!key || !isValidLoreKey(key)) {
        return json({ error: 'Invalid lore card key' }, { status: 400 });
    }

    // Get or create editor ID from cookie
    let editorId = event.cookies.get(EDITOR_COOKIE);
    let isNewEditor = false;

    if (!editorId) {
        editorId = generateEditorId();
        isNewEditor = true;
    }

    // Hash IP and user-agent
    const clientIp = getClientIp(event.request);
    const ipHash = hashIp(clientIp);
    const userAgent = event.request.headers.get('user-agent') || '';
    const userAgentHash = userAgent ? hashUserAgent(userAgent) : undefined;

    // Check if blocked
    const blockCheck = await isBlocked(editorId, ipHash);
    if (blockCheck.blocked) {
        return json({ error: blockCheck.reason }, { status: 403 });
    }

    // Check rate limits and cooldown
    const limitCheck = await checkAllLimits(editorId, ipHash);
    if (!limitCheck.allowed) {
        return json(
            { 
                error: limitCheck.reason,
                retryAfterSeconds: limitCheck.retryAfterSeconds 
            },
            { 
                status: 429,
                headers: limitCheck.retryAfterSeconds 
                    ? { 'Retry-After': limitCheck.retryAfterSeconds.toString() }
                    : {}
            }
        );
    }

    // Parse and validate body
    let body: unknown;
    try {
        body = await event.request.json();
    } catch {
        return json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const validation = validateLoreEdit(body);
    if (!validation.valid) {
        return json({ error: 'Validation failed', details: validation.errors }, { status: 400 });
    }

    const { title, content } = validation.normalized!;

    // Perform the edit
    const result = await editCard(key, title, content, editorId, ipHash, userAgentHash);

    if (!result.success) {
        return json({ error: result.error }, { status: 400 });
    }

    // Set editor cookie if new
    if (isNewEditor) {
        event.cookies.set(EDITOR_COOKIE, editorId, {
            path: '/',
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
            maxAge: COOKIE_MAX_AGE
        });
    }

    return json({ card: result.card });
};
