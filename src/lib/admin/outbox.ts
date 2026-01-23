/**
 * Outbox queue for offline-resilient admin operations.
 * Stores pending requests in localStorage with coalescing by key.
 * Phase 1: Week PUT operations
 * Phase 3A: Week create, publish, clone operations
 */

export type OutboxItemStatus = 
  | 'pending'           // Ready to sync
  | 'syncing'           // Currently being sent
  | 'failed_validation' // 400 error, needs user fix
  | 'failed_auth'       // 401/403, needs re-login
  | 'failed_server';    // 5xx, will retry with backoff

export type OutboxOpKind = 
  | 'week:update'   // PUT /api/schedule/week/:id
  | 'week:create'   // POST /api/schedule/weeks
  | 'week:publish'; // POST /api/schedule/week/:id/publish

// Base fields for all outbox items
interface OutboxItemBase {
  id: string;                    // UUID for this item
  key: string;                   // Coalesce key
  kind: OutboxOpKind;            // Operation type
  status: OutboxItemStatus;
  createdAt: number;             // timestamp ms
  updatedAt: number;             // timestamp ms
  attemptCount: number;          // number of sync attempts
  nextRetryAt: number;           // timestamp ms (for backoff)
  lastError?: string;            // last error message
}

// Week update (PUT) - Phase 1
export interface WeekUpdateItem extends OutboxItemBase {
  kind: 'week:update';
  url: string;
  method: 'PUT';
  payload: unknown;
  weekId: string;               // may be placeholderId
}

// Week create (POST) - Phase 3A
export interface WeekCreateItem extends OutboxItemBase {
  kind: 'week:create';
  placeholderId: string;        // local:<uuid>
  weekStartISO: string;         // for dedup/coalesce
  timezone: string;
  payload: unknown;             // full week data to create
  cloneFromWeekId?: string;     // if cloned locally
}

// Week publish (POST) - Phase 3A
export interface WeekPublishItem extends OutboxItemBase {
  kind: 'week:publish';
  weekId: string;               // may be placeholderId initially
}

export type OutboxItem = WeekUpdateItem | WeekCreateItem | WeekPublishItem;

// Legacy interface for backward compatibility with Phase 1
export interface LegacyOutboxItem {
  id: string;
  key: string;
  url: string;
  method: 'PUT';
  payload: unknown;
  status: OutboxItemStatus;
  createdAt: number;
  updatedAt: number;
  attemptCount: number;
  nextRetryAt: number;
  lastError?: string;
}

const OUTBOX_KEY = 'admin_outbox';

/**
 * Generate a simple UUID v4.
 */
function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Load all outbox items from localStorage.
 */
export function loadOutbox(): OutboxItem[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const raw = localStorage.getItem(OUTBOX_KEY);
    if (!raw) return [];
    
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.removeItem(OUTBOX_KEY);
      return [];
    }
    
    return parsed as OutboxItem[];
  } catch {
    localStorage.removeItem(OUTBOX_KEY);
    return [];
  }
}

/**
 * Save outbox items to localStorage.
 */
export function saveOutbox(items: OutboxItem[]): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(items));
  } catch (e) {
    console.warn('[Outbox] Failed to save:', e);
  }
}

/**
 * Upsert a week:update item into the outbox, coalescing by key.
 * If an item with the same key exists, it is replaced (coalesced).
 * Returns the new or updated item.
 */
export function upsertOutboxItem(
  key: string,
  url: string,
  method: 'PUT',
  payload: unknown,
  weekId?: string
): WeekUpdateItem {
  const items = loadOutbox();
  const now = Date.now();
  
  const existingIndex = items.findIndex(item => item.key === key);
  
  if (existingIndex >= 0) {
    // Coalesce: update existing item with new payload
    const existing = items[existingIndex] as WeekUpdateItem;
    const updated: WeekUpdateItem = {
      ...existing,
      url,
      payload,
      status: 'pending', // Reset status on new edit
      updatedAt: now,
      attemptCount: 0,   // Reset attempts on new edit
      nextRetryAt: now,  // Ready to sync immediately
      lastError: undefined,
    };
    items[existingIndex] = updated;
    saveOutbox(items);
    return updated;
  }
  
  // Create new item
  const newItem: WeekUpdateItem = {
    id: uuid(),
    key,
    kind: 'week:update',
    url,
    method,
    payload,
    weekId: weekId || key.split(':')[1], // extract from key if not provided
    status: 'pending',
    createdAt: now,
    updatedAt: now,
    attemptCount: 0,
    nextRetryAt: now,
  };
  
  items.push(newItem);
  saveOutbox(items);
  return newItem;
}

/**
 * Add or update a week:create item.
 * Coalesces by weekStartISO - only one create per week start.
 */
export function upsertWeekCreate(
  placeholderId: string,
  weekStartISO: string,
  timezone: string,
  payload: unknown,
  cloneFromWeekId?: string
): WeekCreateItem {
  const items = loadOutbox();
  const now = Date.now();
  const key = `week:create:${weekStartISO}`;
  
  const existingIndex = items.findIndex(item => item.key === key);
  
  if (existingIndex >= 0) {
    // Coalesce: update existing create with new payload
    const existing = items[existingIndex] as WeekCreateItem;
    const updated: WeekCreateItem = {
      ...existing,
      payload,
      status: 'pending',
      updatedAt: now,
      attemptCount: 0,
      nextRetryAt: now,
      lastError: undefined,
    };
    items[existingIndex] = updated;
    saveOutbox(items);
    return updated;
  }
  
  // Create new item
  const newItem: WeekCreateItem = {
    id: uuid(),
    key,
    kind: 'week:create',
    placeholderId,
    weekStartISO,
    timezone,
    payload,
    cloneFromWeekId,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
    attemptCount: 0,
    nextRetryAt: now,
  };
  
  items.push(newItem);
  saveOutbox(items);
  return newItem;
}

/**
 * Add a week:publish item.
 * Does not coalesce - each publish is distinct (but idempotent on server).
 */
export function addWeekPublish(weekId: string): WeekPublishItem {
  const items = loadOutbox();
  const now = Date.now();
  const key = `week:publish:${weekId}`;
  
  // Check if already queued (prevent duplicate publish queue)
  const existing = items.find(item => item.key === key);
  if (existing) {
    return existing as WeekPublishItem;
  }
  
  const newItem: WeekPublishItem = {
    id: uuid(),
    key,
    kind: 'week:publish',
    weekId,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
    attemptCount: 0,
    nextRetryAt: now,
  };
  
  items.push(newItem);
  saveOutbox(items);
  return newItem;
}

/**
 * Update weekId in outbox items (for ID remapping after create sync).
 */
export function remapOutboxWeekIds(placeholderId: string, serverId: string): number {
  const items = loadOutbox();
  let updated = 0;
  
  for (const item of items) {
    if (item.kind === 'week:update' && item.weekId === placeholderId) {
      (item as WeekUpdateItem).weekId = serverId;
      (item as WeekUpdateItem).url = item.url.replace(placeholderId, serverId);
      updated++;
    } else if (item.kind === 'week:publish' && item.weekId === placeholderId) {
      (item as WeekPublishItem).weekId = serverId;
      updated++;
    }
  }
  
  if (updated > 0) {
    saveOutbox(items);
  }
  
  return updated;
}

/**
 * Get outbox items by kind.
 */
export function getItemsByKind(kind: OutboxOpKind): OutboxItem[] {
  const items = loadOutbox();
  return items.filter(item => item.kind === kind);
}

/**
 * Get create item by placeholder ID.
 */
export function getCreateItemByPlaceholder(placeholderId: string): WeekCreateItem | null {
  const items = loadOutbox();
  return items.find(item => 
    item.kind === 'week:create' && (item as WeekCreateItem).placeholderId === placeholderId
  ) as WeekCreateItem | null;
}

/**
 * Check if a weekStartISO already has a pending create.
 */
export function hasCreateForWeekStart(weekStartISO: string): boolean {
  const items = loadOutbox();
  return items.some(item => 
    item.kind === 'week:create' && (item as WeekCreateItem).weekStartISO === weekStartISO
  );
}

/**
 * Remove an item from the outbox by ID.
 */
export function removeOutboxItem(id: string): void {
  const items = loadOutbox();
  const filtered = items.filter(item => item.id !== id);
  saveOutbox(filtered);
}

/**
 * Update an item's status and error message.
 */
export function updateOutboxItemStatus(
  id: string,
  status: OutboxItemStatus,
  error?: string
): OutboxItem | null {
  const items = loadOutbox();
  const index = items.findIndex(item => item.id === id);
  
  if (index < 0) return null;
  
  const item = items[index];
  const now = Date.now();
  
  // Calculate backoff for retryable failures
  let nextRetryAt = now;
  if (status === 'failed_server') {
    // Exponential backoff: 1s, 2s, 4s, 8s, 16s, 32s, cap 60s
    const backoffMs = Math.min(1000 * Math.pow(2, item.attemptCount), 60000);
    nextRetryAt = now + backoffMs;
  }
  
  const updated: OutboxItem = {
    ...item,
    status,
    updatedAt: now,
    attemptCount: item.attemptCount + 1,
    nextRetryAt,
    lastError: error,
  };
  
  items[index] = updated;
  saveOutbox(items);
  return updated;
}

/**
 * Mark an item as syncing.
 */
export function markOutboxItemSyncing(id: string): OutboxItem | null {
  const items = loadOutbox();
  const index = items.findIndex(item => item.id === id);
  
  if (index < 0) return null;
  
  const updated: OutboxItem = {
    ...items[index],
    status: 'syncing',
    updatedAt: Date.now(),
  };
  
  items[index] = updated;
  saveOutbox(items);
  return updated;
}

/**
 * Get pending items ready for sync (status=pending and nextRetryAt <= now).
 */
export function getPendingItems(): OutboxItem[] {
  const items = loadOutbox();
  const now = Date.now();
  
  return items.filter(item => 
    item.status === 'pending' && item.nextRetryAt <= now
  );
}

/**
 * Get retryable items (failed_server with nextRetryAt <= now).
 */
export function getRetryableItems(): OutboxItem[] {
  const items = loadOutbox();
  const now = Date.now();
  
  return items.filter(item => 
    item.status === 'failed_server' && item.nextRetryAt <= now
  );
}

/**
 * Get count of items that need attention (pending, syncing, or failed_server).
 */
export function getPendingCount(): number {
  const items = loadOutbox();
  return items.filter(item => 
    item.status === 'pending' || 
    item.status === 'syncing' || 
    item.status === 'failed_server'
  ).length;
}

/**
 * Check if there's a blocked item (failed_validation or failed_auth).
 */
export function hasBlockedItem(): { blocked: boolean; reason?: 'auth' | 'validation'; error?: string } {
  const items = loadOutbox();
  
  const authBlocked = items.find(item => item.status === 'failed_auth');
  if (authBlocked) {
    return { blocked: true, reason: 'auth', error: authBlocked.lastError };
  }
  
  const validationBlocked = items.find(item => item.status === 'failed_validation');
  if (validationBlocked) {
    return { blocked: true, reason: 'validation', error: validationBlocked.lastError };
  }
  
  return { blocked: false };
}

/**
 * Clear all outbox items (e.g., on logout).
 */
export function clearOutbox(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(OUTBOX_KEY);
}

/**
 * Build a coalesce key for a week PUT operation.
 */
export function weekPutKey(weekId: string, mode: 'draft' | 'live'): string {
  return `week:${weekId}:${mode}:PUT`;
}
