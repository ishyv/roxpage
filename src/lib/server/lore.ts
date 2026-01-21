import { createHash } from 'crypto';
import { ObjectId } from 'mongodb';
import { collections } from './db';
import {
    type LoreCardKey,
    type LoreCardDoc,
    type LoreBlockDoc,
    type LoreHistoryEntry,
    type LoreCard,
    type LoreCardAdmin,
    type LoreBlock,
    LORE_CARD_KEYS,
    DEFAULT_LORE_CARDS,
    RATE_LIMITS,
    VALIDATION,
    docToLoreCard,
    docToLoreCardAdmin,
    docToLoreBlock
} from './lore-types';

// ========== Hashing utilities ==========
export function hashIp(ip: string): string {
    return createHash('sha256').update(ip + '_lore_salt').digest('hex').slice(0, 16);
}

export function hashUserAgent(ua: string): string {
    return createHash('sha256').update(ua).digest('hex').slice(0, 12);
}

export function generateEditorId(): string {
    return createHash('sha256')
        .update(Date.now().toString() + Math.random().toString())
        .digest('hex')
        .slice(0, 24);
}

// ========== Validation ==========
export interface ValidationResult {
    valid: boolean;
    errors: string[];
    normalized?: { title: string; content: string };
}

export function validateLoreEdit(input: unknown): ValidationResult {
    const errors: string[] = [];

    if (!input || typeof input !== 'object') {
        return { valid: false, errors: ['Invalid input'] };
    }

    const { title, content } = input as Record<string, unknown>;

    if (typeof title !== 'string') {
        errors.push('Title must be a string');
    }
    if (typeof content !== 'string') {
        errors.push('Content must be a string');
    }

    if (errors.length > 0) {
        return { valid: false, errors };
    }

    const trimmedTitle = (title as string).trim();
    const trimmedContent = (content as string).trim();

    if (trimmedTitle.length === 0) {
        errors.push('Title cannot be empty');
    }
    if (trimmedTitle.length > VALIDATION.TITLE_MAX_LENGTH) {
        errors.push(`Title cannot exceed ${VALIDATION.TITLE_MAX_LENGTH} characters`);
    }
    if (trimmedContent.length === 0) {
        errors.push('Content cannot be empty');
    }
    if (trimmedContent.length > VALIDATION.CONTENT_MAX_LENGTH) {
        errors.push(`Content cannot exceed ${VALIDATION.CONTENT_MAX_LENGTH} characters`);
    }

    if (errors.length > 0) {
        return { valid: false, errors };
    }

    return {
        valid: true,
        errors: [],
        normalized: { title: trimmedTitle, content: trimmedContent }
    };
}

export function isValidLoreKey(key: string): key is LoreCardKey {
    return LORE_CARD_KEYS.includes(key as LoreCardKey);
}

// ========== Initialization ==========
export async function ensureLoreCards(): Promise<void> {
    const col = await collections.loreCards();
    
    for (const key of LORE_CARD_KEYS) {
        const defaults = DEFAULT_LORE_CARDS[key];
        await col.updateOne(
            { key },
            {
                $setOnInsert: {
                    key,
                    title: defaults.title,
                    content: defaults.content,
                    defaultTitle: defaults.title,
                    defaultContent: defaults.content,
                    updatedAt: new Date(),
                    history: []
                }
            },
            { upsert: true }
        );
    }
}

export async function ensureLoreIndexes(): Promise<void> {
    const cards = await collections.loreCards();
    await cards.createIndex({ key: 1 }, { unique: true });

    const blocks = await collections.loreBlocks();
    await blocks.createIndex({ editorId: 1 });
    await blocks.createIndex({ ipHash: 1 });
    await blocks.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

    const limits = await collections.rateLimits();
    await limits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
}

// ========== Public Card Operations ==========
export async function getAllCards(): Promise<LoreCard[]> {
    await ensureLoreCards();
    const col = await collections.loreCards();
    const docs = await col.find({}).sort({ key: 1 }).toArray();
    return docs.map(docToLoreCard);
}

export async function getCardByKey(key: LoreCardKey): Promise<LoreCard | null> {
    await ensureLoreCards();
    const col = await collections.loreCards();
    const doc = await col.findOne({ key });
    return doc ? docToLoreCard(doc) : null;
}

// ========== Admin Card Operations ==========
export async function getAllCardsAdmin(): Promise<LoreCardAdmin[]> {
    await ensureLoreCards();
    const col = await collections.loreCards();
    const docs = await col.find({}).sort({ key: 1 }).toArray();
    return docs.map(docToLoreCardAdmin);
}

export async function getCardByKeyAdmin(key: LoreCardKey): Promise<LoreCardAdmin | null> {
    await ensureLoreCards();
    const col = await collections.loreCards();
    const doc = await col.findOne({ key });
    return doc ? docToLoreCardAdmin(doc) : null;
}

// ========== Block Checking ==========
export async function isBlocked(editorId?: string, ipHash?: string): Promise<{ blocked: boolean; reason?: string }> {
    const col = await collections.loreBlocks();
    const now = new Date();

    const identityConditions: Record<string, unknown>[] = [];
    if (editorId) identityConditions.push({ editorId });
    if (ipHash) identityConditions.push({ ipHash });

    if (identityConditions.length === 0) {
        return { blocked: false };
    }

    // Find block matching identity AND (not expired OR no expiry set)
    const block = await col.findOne({
        $and: [
            { $or: identityConditions },
            {
                $or: [
                    { expiresAt: { $exists: false } },
                    { expiresAt: { $gt: now } }
                ]
            }
        ]
    });

    if (block) {
        return { blocked: true, reason: block.reason || 'You have been blocked from editing' };
    }

    return { blocked: false };
}

// ========== Rate Limiting ==========
interface RateLimitResult {
    allowed: boolean;
    retryAfterSeconds?: number;
    reason?: string;
}

async function checkRateLimit(
    scope: 'lore_edit_editor' | 'lore_edit_ip',
    key: string,
    maxCount: number,
    windowSeconds: number
): Promise<RateLimitResult> {
    const col = await collections.rateLimits();
    const now = new Date();
    const windowStart = Math.floor(now.getTime() / 1000 / windowSeconds) * windowSeconds;
    const docId = `${scope}:${key}:${windowStart}`;
    const expiresAt = new Date((windowStart + windowSeconds) * 1000);

    const result = await col.findOneAndUpdate(
        { _id: docId },
        {
            $inc: { count: 1 },
            $setOnInsert: { scope, key, expiresAt }
        },
        { upsert: true, returnDocument: 'after' }
    );

    const count = result?.count || 1;

    if (count > maxCount) {
        const retryAfter = Math.ceil((expiresAt.getTime() - now.getTime()) / 1000);
        return {
            allowed: false,
            retryAfterSeconds: retryAfter,
            reason: scope === 'lore_edit_editor'
                ? `Too many edits. Please wait ${retryAfter} seconds.`
                : `Rate limit exceeded. Please wait ${retryAfter} seconds.`
        };
    }

    return { allowed: true };
}

async function checkCooldown(editorId: string): Promise<RateLimitResult> {
    const col = await collections.rateLimits();
    const now = new Date();
    const docId = `lore_cooldown:${editorId}`;

    const existing = await col.findOne({ _id: docId });

    if (existing && existing.expiresAt > now) {
        const retryAfter = Math.ceil((existing.expiresAt.getTime() - now.getTime()) / 1000);
        return {
            allowed: false,
            retryAfterSeconds: retryAfter,
            reason: `Please wait ${retryAfter} seconds before editing again.`
        };
    }

    return { allowed: true };
}

async function setCooldown(editorId: string): Promise<void> {
    const col = await collections.rateLimits();
    const expiresAt = new Date(Date.now() + RATE_LIMITS.COOLDOWN_SECONDS * 1000);

    await col.updateOne(
        { _id: `lore_cooldown:${editorId}` },
        {
            $set: {
                scope: 'lore_cooldown',
                key: editorId,
                count: 1,
                expiresAt
            }
        },
        { upsert: true }
    );
}

export async function checkAllLimits(editorId: string, ipHash: string): Promise<RateLimitResult> {
    // Check cooldown first
    const cooldownResult = await checkCooldown(editorId);
    if (!cooldownResult.allowed) return cooldownResult;

    // Check editor rate limit
    const editorResult = await checkRateLimit(
        'lore_edit_editor',
        editorId,
        RATE_LIMITS.EDITOR_MAX,
        RATE_LIMITS.EDITOR_WINDOW_SECONDS
    );
    if (!editorResult.allowed) return editorResult;

    // Check IP rate limit
    const ipResult = await checkRateLimit(
        'lore_edit_ip',
        ipHash,
        RATE_LIMITS.IP_MAX,
        RATE_LIMITS.IP_WINDOW_SECONDS
    );
    if (!ipResult.allowed) return ipResult;

    return { allowed: true };
}

// ========== Edit Card ==========
export interface EditResult {
    success: boolean;
    card?: LoreCard;
    error?: string;
    retryAfterSeconds?: number;
}

export async function editCard(
    key: LoreCardKey,
    title: string,
    content: string,
    editorId: string,
    ipHash: string,
    userAgentHash?: string
): Promise<EditResult> {
    const col = await collections.loreCards();
    const now = new Date();

    // Get current card
    const currentDoc = await col.findOne({ key });
    if (!currentDoc) {
        return { success: false, error: 'Card not found' };
    }

    // Build history entry
    const historyEntry: LoreHistoryEntry = {
        at: now,
        editorId,
        ipHash,
        userAgentHash,
        prevTitle: currentDoc.title,
        prevContent: currentDoc.content,
        newTitle: title,
        newContent: content,
        action: 'edit'
    };

    // Update card with capped history
    const result = await col.findOneAndUpdate(
        { key },
        {
            $set: {
                title,
                content,
                updatedAt: now,
                updatedBy: { editorId, ipHash, userAgentHash }
            },
            $push: {
                history: {
                    $each: [historyEntry],
                    $slice: -RATE_LIMITS.HISTORY_CAP
                }
            }
        },
        { returnDocument: 'after' }
    );

    if (!result) {
        return { success: false, error: 'Failed to update card' };
    }

    // Set cooldown after successful edit
    await setCooldown(editorId);

    return { success: true, card: docToLoreCard(result) };
}

// ========== Admin Operations ==========
export async function resetCard(key: LoreCardKey): Promise<EditResult> {
    const col = await collections.loreCards();
    const now = new Date();

    const currentDoc = await col.findOne({ key });
    if (!currentDoc) {
        return { success: false, error: 'Card not found' };
    }

    const historyEntry: LoreHistoryEntry = {
        at: now,
        prevTitle: currentDoc.title,
        prevContent: currentDoc.content,
        newTitle: currentDoc.defaultTitle,
        newContent: currentDoc.defaultContent,
        action: 'admin_reset'
    };

    const result = await col.findOneAndUpdate(
        { key },
        {
            $set: {
                title: currentDoc.defaultTitle,
                content: currentDoc.defaultContent,
                updatedAt: now,
                updatedBy: undefined
            },
            $push: {
                history: {
                    $each: [historyEntry],
                    $slice: -RATE_LIMITS.HISTORY_CAP
                }
            }
        },
        { returnDocument: 'after' }
    );

    if (!result) {
        return { success: false, error: 'Failed to reset card' };
    }

    return { success: true, card: docToLoreCard(result) };
}

export async function rollbackCard(key: LoreCardKey, historyIndex: number): Promise<EditResult> {
    const col = await collections.loreCards();
    const now = new Date();

    const currentDoc = await col.findOne({ key });
    if (!currentDoc) {
        return { success: false, error: 'Card not found' };
    }

    if (historyIndex < 0 || historyIndex >= currentDoc.history.length) {
        return { success: false, error: 'Invalid history index' };
    }

    const targetEntry = currentDoc.history[historyIndex];
    const rollbackTitle = targetEntry.prevTitle;
    const rollbackContent = targetEntry.prevContent;

    const historyEntry: LoreHistoryEntry = {
        at: now,
        prevTitle: currentDoc.title,
        prevContent: currentDoc.content,
        newTitle: rollbackTitle,
        newContent: rollbackContent,
        action: 'admin_rollback'
    };

    const result = await col.findOneAndUpdate(
        { key },
        {
            $set: {
                title: rollbackTitle,
                content: rollbackContent,
                updatedAt: now,
                updatedBy: undefined
            },
            $push: {
                history: {
                    $each: [historyEntry],
                    $slice: -RATE_LIMITS.HISTORY_CAP
                }
            }
        },
        { returnDocument: 'after' }
    );

    if (!result) {
        return { success: false, error: 'Failed to rollback card' };
    }

    return { success: true, card: docToLoreCard(result) };
}

// ========== Block Management ==========
export async function getAllBlocks(): Promise<LoreBlock[]> {
    const col = await collections.loreBlocks();
    const now = new Date();

    // Get active blocks (not expired)
    const docs = await col.find({
        $or: [
            { expiresAt: { $exists: false } },
            { expiresAt: { $gt: now } }
        ]
    }).sort({ createdAt: -1 }).toArray();

    return docs.map(docToLoreBlock);
}

export async function createBlock(
    editorId?: string,
    ipHash?: string,
    reason?: string,
    expiresAt?: Date
): Promise<LoreBlock> {
    if (!editorId && !ipHash) {
        throw new Error('Must specify editorId or ipHash');
    }

    const col = await collections.loreBlocks();
    const doc: Omit<LoreBlockDoc, '_id'> & { _id?: ObjectId } = {
        editorId,
        ipHash,
        reason,
        createdAt: new Date(),
        expiresAt
    };

    const result = await col.insertOne(doc as LoreBlockDoc);
    return {
        id: result.insertedId.toString(),
        editorId,
        ipHash,
        reason,
        createdAt: doc.createdAt.toISOString(),
        expiresAt: expiresAt?.toISOString()
    };
}

export async function deleteBlock(id: string): Promise<boolean> {
    const col = await collections.loreBlocks();
    const result = await col.deleteOne({ _id: new ObjectId(id) });
    return result.deletedCount === 1;
}