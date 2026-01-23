/**
 * localStorage draft storage helpers for Schedule Manager.
 * Stores per-week drafts with debounced writes.
 */

export interface ScheduleDraft {
    weekStartISO: string;
    timezone: string;
    accuracyRate?: number;
    approxSpawnText?: string;
    days: {
        dow: number;
        dayLabel: string;
        slots: {
            title: string;
            time?: string;
            type: string;
        }[];
    }[];
}

const DRAFT_PREFIX = 'schedule_draft:';

/**
 * Generate localStorage key for a week draft.
 */
export function getDraftKey(weekId: string, mode: 'live' | 'draft'): string {
    return `${DRAFT_PREFIX}${weekId}:${mode}`;
}

/**
 * Load a draft from localStorage. Returns null if not found or invalid.
 */
export function loadDraft(weekId: string, mode: 'live' | 'draft'): ScheduleDraft | null {
    if (typeof window === 'undefined') return null;
    
    const key = getDraftKey(weekId, mode);
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        
        const parsed = JSON.parse(raw);
        
        // Basic validation
        if (!parsed || typeof parsed !== 'object') {
            clearDraft(weekId, mode);
            return null;
        }
        if (typeof parsed.weekStartISO !== 'string' || !Array.isArray(parsed.days)) {
            clearDraft(weekId, mode);
            return null;
        }
        
        return parsed as ScheduleDraft;
    } catch {
        // Invalid JSON, clear it
        clearDraft(weekId, mode);
        return null;
    }
}

/**
 * Save a draft to localStorage.
 */
export function saveDraft(weekId: string, mode: 'live' | 'draft', data: ScheduleDraft): void {
    if (typeof window === 'undefined') return;
    
    const key = getDraftKey(weekId, mode);
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
        console.warn('Failed to save draft to localStorage:', e);
    }
}

/**
 * Clear a draft from localStorage.
 */
export function clearDraft(weekId: string, mode: 'live' | 'draft'): void {
    if (typeof window === 'undefined') return;
    
    const key = getDraftKey(weekId, mode);
    try {
        localStorage.removeItem(key);
    } catch {
        // Ignore errors
    }
}

/**
 * Remap localStorage draft keys from an old weekId to a new weekId.
 * Migrates both 'draft' and 'live' modes if present.
 */
export function remapDraftKeys(oldWeekId: string, newWeekId: string): void {
    if (typeof window === 'undefined' || oldWeekId === newWeekId) return;
    try {
        (['draft', 'live'] as const).forEach(mode => {
            const oldKey = getDraftKey(oldWeekId, mode);
            const newKey = getDraftKey(newWeekId, mode);
            const data = localStorage.getItem(oldKey);
            if (data && !localStorage.getItem(newKey)) {
                localStorage.setItem(newKey, data);
            }
            if (data) {
                localStorage.removeItem(oldKey);
            }
        });
    } catch (e) {
        console.warn('Failed to remap draft keys:', e);
    }
}

/**
 * Check if a draft exists for a week.
 */
export function hasDraft(weekId: string, mode: 'live' | 'draft'): boolean {
    if (typeof window === 'undefined') return false;
    
    const key = getDraftKey(weekId, mode);
    return localStorage.getItem(key) !== null;
}

/**
 * Create a debounced function.
 */
export function debounce<T extends (...args: unknown[]) => void>(
    fn: T,
    delay: number
): (...args: Parameters<T>) => void {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    
    return (...args: Parameters<T>) => {
        if (timeoutId) {
            clearTimeout(timeoutId);
        }
        timeoutId = setTimeout(() => {
            fn(...args);
            timeoutId = null;
        }, delay);
    };
}

/**
 * Extract editable DTO from a full schedule object.
 */
export function extractEditableDTO(schedule: {
    weekStartISO: string;
    timezone: string;
    accuracyRate?: number;
    approxSpawnText?: string;
    days: {
        dow: number;
        dayLabel: string;
        slots: {
            title: string;
            time?: string;
            type: string;
        }[];
    }[];
}): ScheduleDraft {
    return {
        weekStartISO: schedule.weekStartISO,
        timezone: schedule.timezone,
        accuracyRate: schedule.accuracyRate,
        approxSpawnText: schedule.approxSpawnText,
        days: schedule.days.map(day => ({
            dow: day.dow,
            dayLabel: day.dayLabel,
            slots: day.slots.map(slot => ({
                title: slot.title,
                time: slot.time,
                type: slot.type
            }))
        }))
    };
}
