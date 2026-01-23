/**
 * Categories cache for offline-resilient admin operations.
 * Stores categories in localStorage for offline viewing.
 * Phase 2: Categories are read-only when offline.
 */

export interface CachedCategory {
  id: string;
  key: string;
  name: string;
  color: string;
  order: number;
  isSystem?: boolean;
}

export interface CategoriesCache {
  savedAt: number;              // epoch ms
  categories: CachedCategory[]; // cached category list
  source: 'server' | 'cache';   // origin indicator
}

const CACHE_KEY = 'admin_categories_cache_v1';
const CACHE_STALE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Load categories cache from localStorage.
 */
export function loadCategoriesCache(): CategoriesCache | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    
    const parsed = JSON.parse(raw);
    
    // Basic validation
    if (!parsed || typeof parsed !== 'object') {
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
    
    if (!Array.isArray(parsed.categories) || typeof parsed.savedAt !== 'number') {
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
    
    return {
      savedAt: parsed.savedAt,
      categories: parsed.categories,
      source: 'cache',
    };
  } catch {
    localStorage.removeItem(CACHE_KEY);
    return null;
  }
}

/**
 * Save categories to localStorage cache.
 */
export function saveCategoriesCache(categories: CachedCategory[]): void {
  if (typeof window === 'undefined') return;
  
  const cache: CategoriesCache = {
    savedAt: Date.now(),
    categories,
    source: 'server',
  };
  
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch (e) {
    console.warn('[CategoriesCache] Failed to save:', e);
  }
}

/**
 * Get cached categories (convenience function).
 */
export function getCachedCategories(): CachedCategory[] | null {
  const cache = loadCategoriesCache();
  return cache?.categories ?? null;
}

/**
 * Check if cache is stale (older than 7 days).
 */
export function isCacheStale(): boolean {
  const cache = loadCategoriesCache();
  if (!cache) return true;
  
  const age = Date.now() - cache.savedAt;
  return age > CACHE_STALE_MS;
}

/**
 * Get cache age in human-readable format.
 */
export function getCacheAge(): string | null {
  const cache = loadCategoriesCache();
  if (!cache) return null;
  
  const ageMs = Date.now() - cache.savedAt;
  const minutes = Math.floor(ageMs / 60000);
  const hours = Math.floor(ageMs / 3600000);
  const days = Math.floor(ageMs / 86400000);
  
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'just now';
}

/**
 * Clear the categories cache.
 */
export function clearCategoriesCache(): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // Ignore errors
  }
}

// ============ Category In-Use Detection ============

interface SlotData {
  type: string;
  [key: string]: unknown;
}

interface DayData {
  slots: SlotData[];
  [key: string]: unknown;
}

interface SchedulePayload {
  days: DayData[];
  [key: string]: unknown;
}

interface CategoryUsage {
  source: 'draft' | 'outbox';
  weekId?: string;
  mode?: string;
  key?: string;
}

/**
 * Find all local drafts referencing a category key.
 * Scans localStorage for schedule_draft: entries.
 */
export function findCategoryInDrafts(categoryKey: string): CategoryUsage[] {
  if (typeof window === 'undefined') return [];
  
  const usages: CategoryUsage[] = [];
  const draftPrefix = 'schedule_draft:';
  
  for (let i = 0; i < localStorage.length; i++) {
    const storageKey = localStorage.key(i);
    if (!storageKey || !storageKey.startsWith(draftPrefix)) continue;
    
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) continue;
      
      const draft = JSON.parse(raw) as SchedulePayload;
      if (!draft.days || !Array.isArray(draft.days)) continue;
      
      // Check if any slot uses this category
      const found = draft.days.some(day => 
        day.slots?.some(slot => slot.type === categoryKey)
      );
      
      if (found) {
        // Parse weekId and mode from key: schedule_draft:{weekId}:{mode}
        const parts = storageKey.slice(draftPrefix.length).split(':');
        usages.push({
          source: 'draft',
          weekId: parts[0],
          mode: parts[1],
        });
      }
    } catch {
      // Ignore malformed drafts
    }
  }
  
  return usages;
}

/**
 * Find outbox items referencing a category key in their payload.
 */
export function findCategoryInOutbox(categoryKey: string): CategoryUsage[] {
  if (typeof window === 'undefined') return [];
  
  const usages: CategoryUsage[] = [];
  const outboxKey = 'admin_outbox';
  
  try {
    const raw = localStorage.getItem(outboxKey);
    if (!raw) return [];
    
    const items = JSON.parse(raw) as { key: string; payload: SchedulePayload }[];
    if (!Array.isArray(items)) return [];
    
    for (const item of items) {
      const payload = item.payload;
      if (!payload?.days || !Array.isArray(payload.days)) continue;
      
      const found = payload.days.some(day =>
        day.slots?.some(slot => slot.type === categoryKey)
      );
      
      if (found) {
        usages.push({
          source: 'outbox',
          key: item.key,
        });
      }
    }
  } catch {
    // Ignore errors
  }
  
  return usages;
}

/**
 * Check if a category is referenced in any local data.
 * Returns combined usage info from drafts and outbox.
 */
export function isCategoryInUse(categoryKey: string): { inUse: boolean; usages: CategoryUsage[] } {
  const draftUsages = findCategoryInDrafts(categoryKey);
  const outboxUsages = findCategoryInOutbox(categoryKey);
  const allUsages = [...draftUsages, ...outboxUsages];
  
  return {
    inUse: allUsages.length > 0,
    usages: allUsages,
  };
}
