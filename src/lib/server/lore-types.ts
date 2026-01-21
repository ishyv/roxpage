import type { ObjectId } from "mongodb";

// ========== Fixed card keys ==========
export const LORE_CARD_KEYS = ['prologue', 'interlude', 'bygones', 'epilogue'] as const;
export type LoreCardKey = typeof LORE_CARD_KEYS[number];

// ========== Default content for initialization ==========
export const DEFAULT_LORE_CARDS: Record<LoreCardKey, { title: string; content: string }> = {
    prologue: {
        title: "Prologue",
        content: "Yet to be written..."
    },
    interlude: {
        title: "Interlude",
        content: "Yet to be written..."
    },
    bygones: {
        title: "Bygones",
        content: "Yet to be written..."
    },
    epilogue: {
        title: "Epilogue",
        content: "Yet to be written..."
    }
};

// ========== History entry ==========
export interface LoreHistoryEntry {
    at: Date;
    editorId?: string;
    ipHash?: string;
    userAgentHash?: string;
    prevTitle: string;
    prevContent: string;
    newTitle: string;
    newContent: string;
    action: 'edit' | 'admin_reset' | 'admin_rollback';
}

// ========== MongoDB Documents ==========
export interface LoreCardDoc {
    _id: ObjectId;
    key: LoreCardKey;
    title: string;
    content: string;
    updatedAt: Date;
    updatedBy?: {
        editorId?: string;
        ipHash?: string;
        userAgentHash?: string;
    };
    history: LoreHistoryEntry[];
    defaultTitle: string;
    defaultContent: string;
}

export interface LoreBlockDoc {
    _id: ObjectId;
    editorId?: string;
    ipHash?: string;
    reason?: string;
    createdAt: Date;
    expiresAt?: Date; // TTL index if set
}

export interface RateLimitDoc {
    _id: string; // `${scope}:${key}:${windowStart}`
    scope: 'lore_edit_editor' | 'lore_edit_ip' | 'lore_cooldown';
    key: string; // editorId or ipHash
    count: number;
    expiresAt: Date; // TTL index
}

// ========== Frontend types ==========
export interface LoreCard {
    key: LoreCardKey;
    title: string;
    content: string;
    updatedAt: string;
}

export interface LoreHistoryEntryFrontend {
    at: string;
    editorId?: string;
    ipHash?: string;
    userAgentHash?: string;
    prevTitle: string;
    prevContent: string;
    newTitle: string;
    newContent: string;
    action: 'edit' | 'admin_reset' | 'admin_rollback';
}

export interface LoreCardAdmin extends LoreCard {
    updatedBy?: {
        editorId?: string;
        ipHash?: string;
        userAgentHash?: string;
    };
    history: LoreHistoryEntryFrontend[];
    defaultTitle: string;
    defaultContent: string;
}

export interface LoreBlock {
    id: string;
    editorId?: string;
    ipHash?: string;
    reason?: string;
    createdAt: string;
    expiresAt?: string;
}

// ========== Conversion helpers ==========
export function docToLoreCard(doc: LoreCardDoc): LoreCard {
    return {
        key: doc.key,
        title: doc.title,
        content: doc.content,
        updatedAt: doc.updatedAt.toISOString()
    };
}

export function docToLoreCardAdmin(doc: LoreCardDoc): LoreCardAdmin {
    return {
        key: doc.key,
        title: doc.title,
        content: doc.content,
        updatedAt: doc.updatedAt.toISOString(),
        updatedBy: doc.updatedBy,
        history: doc.history.map(h => ({ ...h, at: h.at.toISOString() })),
        defaultTitle: doc.defaultTitle,
        defaultContent: doc.defaultContent
    };
}

export function docToLoreBlock(doc: LoreBlockDoc): LoreBlock {
    return {
        id: doc._id.toString(),
        editorId: doc.editorId,
        ipHash: doc.ipHash,
        reason: doc.reason,
        createdAt: doc.createdAt.toISOString(),
        expiresAt: doc.expiresAt?.toISOString()
    };
}

// ========== Rate limit tuning (edit here) ==========
export const RATE_LIMITS = {
    // Per editorId: max 2 edits per 60 seconds
    EDITOR_MAX: 2,
    EDITOR_WINDOW_SECONDS: 60,
    // Per ipHash: max 6 edits per 10 minutes
    IP_MAX: 6,
    IP_WINDOW_SECONDS: 600,
    // Cooldown: 30s between edits per editorId
    COOLDOWN_SECONDS: 30,
    // History cap per card
    HISTORY_CAP: 30
};

// ========== Validation limits ==========
export const VALIDATION = {
    TITLE_MAX_LENGTH: 80,
    CONTENT_MAX_LENGTH: 2000
};
