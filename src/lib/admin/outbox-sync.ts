/**
 * Outbox sync engine for offline-resilient admin operations.
 * Provides a Svelte 5 reactive store for sync status.
 * Handles online/offline detection, retry backoff, and auth failures.
 * 
 * Phase 3A: Supports week:create, week:update, week:publish operations.
 * Processing order: create → update → publish (to handle ID dependencies).
 */

import {
  loadOutbox,
  getPendingItems,
  getRetryableItems,
  getPendingCount,
  hasBlockedItem,
  removeOutboxItem,
  updateOutboxItemStatus,
  markOutboxItemSyncing,
  remapOutboxWeekIds,
  type OutboxItem,
  type OutboxItemStatus,
  type WeekCreateItem,
  type WeekPublishItem,
  type WeekUpdateItem,
} from './outbox';
import { requestWithTimeout, isOnline, isRequestError, type RequestError } from './request';
import { addIdMapping } from './id-map';
import { remapDraftKeys } from '$lib/draft-storage';

// ============ Sync Status Store ============

export type SyncState = 
  | 'idle'           // No pending operations
  | 'offline'        // Browser is offline
  | 'pending'        // Has pending operations, waiting to sync
  | 'syncing'        // Currently syncing
  | 'auth_required'  // Blocked on auth failure
  | 'fix_needed';    // Blocked on validation error

export interface SyncStatus {
  state: SyncState;
  pendingCount: number;
  lastSyncAt: number | null;
  message: string;
  lastError?: string;
}

// Svelte 5 reactive state
let syncStatus = $state<SyncStatus>({
  state: 'idle',
  pendingCount: 0,
  lastSyncAt: null,
  message: '',
});

/**
 * Get current sync status (reactive).
 */
export function getSyncStatus(): SyncStatus {
  return syncStatus;
}

/**
 * Update sync status.
 */
function updateStatus(updates: Partial<SyncStatus>): void {
  syncStatus = { ...syncStatus, ...updates };
}

// ============ Sync Engine State ============

let isSyncing = false;
let syncIntervalId: ReturnType<typeof setInterval> | null = null;
let retryTimeoutId: ReturnType<typeof setTimeout> | null = null;
let initialized = false;

// Callbacks for UI integration
type AuthFailureCallback = () => void;
let onAuthFailure: AuthFailureCallback | null = null;
type IdMappedCallback = (oldId: string, newId: string) => void;
let onIdMapped: IdMappedCallback | null = null;

/**
 * Set callback for when auth failure is detected.
 */
export function setAuthFailureCallback(callback: AuthFailureCallback): void {
  onAuthFailure = callback;
}

/**
 * Set callback for when a placeholder ID maps to a server ID.
 */
export function setIdMappedCallback(callback: IdMappedCallback): void {
  onIdMapped = callback;
}

// ============ Sync Engine Core ============

/**
 * Refresh status from outbox state.
 */
export function refreshStatus(): void {
  const pendingCount = getPendingCount();
  const blocked = hasBlockedItem();
  const online = isOnline();
  
  let state: SyncState;
  let message: string;
  
  if (!online) {
    state = 'offline';
    message = pendingCount > 0 
      ? `Offline · ${pendingCount} pending` 
      : 'Offline';
  } else if (blocked.blocked) {
    if (blocked.reason === 'auth') {
      state = 'auth_required';
      message = 'Session expired';
    } else {
      state = 'fix_needed';
      message = blocked.error || 'Fix needed';
    }
  } else if (isSyncing) {
    state = 'syncing';
    message = `Syncing${pendingCount > 1 ? ` (${pendingCount})` : ''}...`;
  } else if (pendingCount > 0) {
    state = 'pending';
    message = `${pendingCount} pending`;
  } else {
    state = 'idle';
    message = syncStatus.lastSyncAt 
      ? `Synced` 
      : '';
  }
  
  updateStatus({ state, pendingCount, message, lastError: blocked.error });
}

/**
 * Process a single outbox item.
 * Returns true if successful, false if failed.
 */
async function processItem(item: OutboxItem): Promise<boolean> {
  markOutboxItemSyncing(item.id);
  refreshStatus();
  
  try {
    let result: Response;
    
    // Handle different operation kinds
    switch (item.kind) {
      case 'week:create':
        result = await processWeekCreate(item as WeekCreateItem);
        break;
      case 'week:publish':
        result = await processWeekPublish(item as WeekPublishItem);
        break;
      case 'week:update':
      default:
        result = await processWeekUpdate(item as WeekUpdateItem);
        break;
    }
    
    if (result.ok) {
      // Success! Remove from outbox
      removeOutboxItem(item.id);
      updateStatus({ lastSyncAt: Date.now() });
      return true;
    }
    
    // This shouldn't happen (request functions throw on non-ok)
    return false;
    
  } catch (err) {
    if (!isRequestError(err)) {
      // Unknown error, mark as server failure for retry
      updateOutboxItemStatus(item.id, 'failed_server', 'Unknown error');
      return false;
    }
    
    const reqErr = err as RequestError;
    
    switch (reqErr.type) {
      case 'auth':
        updateOutboxItemStatus(item.id, 'failed_auth', reqErr.message);
        // Trigger auth failure callback
        if (onAuthFailure) {
          onAuthFailure();
        }
        return false;
        
      case 'validation':
        // Don't retry validation errors - user must fix
        updateOutboxItemStatus(item.id, 'failed_validation', reqErr.message);
        return false;
        
      case 'timeout':
      case 'network':
      case 'server':
        // Retry with backoff
        updateOutboxItemStatus(item.id, 'failed_server', reqErr.message);
        return false;
        
      default:
        updateOutboxItemStatus(item.id, 'failed_server', reqErr.message);
        return false;
    }
  }
}

/**
 * Process a week:update operation.
 */
async function processWeekUpdate(item: WeekUpdateItem): Promise<Response> {
  return await requestWithTimeout(
    item.url,
    {
      method: item.method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item.payload),
    },
    15000
  );
}

/**
 * Process a week:create operation.
 * Handles 409 conflict (week already exists) by fetching the existing week and mapping IDs.
 */
async function processWeekCreate(item: WeekCreateItem): Promise<Response> {
  try {
    const result = await requestWithTimeout(
      '/api/admin/schedule/week',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weekStartISO: item.weekStartISO,
          timezone: item.timezone,
          ...item.payload,
        }),
      },
      15000
    );
    
    // Success! Extract server ID and map it
    const data = await result.json();
    const serverId: string | undefined = data.id || data._id;
    if (serverId) {
      addIdMapping(item.placeholderId, serverId, item.weekStartISO);
      remapOutboxWeekIds(item.placeholderId, serverId);
      remapDraftKeys(item.placeholderId, serverId);
      if (onIdMapped) onIdMapped(item.placeholderId, serverId);
    }
    
    return result;
    
  } catch (err) {
    if (isRequestError(err)) {
      const reqErr = err as RequestError;
      
      // Handle 409 conflict - week already exists
      if (reqErr.status === 409) {
        // Fetch the weeks list to find an exact weekStartISO match
        const existingId = await resolveExistingWeekIdFromList(item.weekStartISO);
        if (existingId) {
          addIdMapping(item.placeholderId, existingId, item.weekStartISO);
          remapOutboxWeekIds(item.placeholderId, existingId);
          remapDraftKeys(item.placeholderId, existingId);
          if (onIdMapped) onIdMapped(item.placeholderId, existingId);
          // Return a fake successful response so item is removed
          return new Response(JSON.stringify({ id: existingId }), { status: 200 });
        } else {
          // Couldn't safely resolve: mark retryable and bubble as unknown to trigger failed_server
          updateOutboxItemStatus(item.id, 'failed_server', '409 unresolved: no exact weekStartISO match');
          throw new Error('409 unresolved');
        }
      }
    }
    throw err;
  }
}

/**
 * Resolve an existing week's ID by scanning the weeks list for exact weekStartISO match.
 */
async function resolveExistingWeekIdFromList(weekStartISO: string): Promise<string | null> {
  try {
    const result = await requestWithTimeout(
      `/api/schedule/weeks`,
      { method: 'GET' },
      10000
    );
    const data = await result.json();
    if (Array.isArray(data)) {
      const match = data.find((w: { weekStartISO?: string }) => w.weekStartISO === weekStartISO);
      return match ? (match.id || match._id || null) : null;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Process a week:publish operation.
 */
async function processWeekPublish(item: WeekPublishItem): Promise<Response> {
  return await requestWithTimeout(
    `/api/admin/schedule/week/${encodeURIComponent(item.weekId)}/publish`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    15000
  );
}

/**
 * Run the sync process.
 * Processes items in order: week:create → week:update → week:publish
 * This ensures IDs are resolved before updates/publishes that depend on them.
 */
export async function runSync(): Promise<{ synced: number; failed: number }> {
  if (isSyncing) {
    return { synced: 0, failed: 0 };
  }
  
  if (!isOnline()) {
    refreshStatus();
    return { synced: 0, failed: 0 };
  }
  
  // Check if blocked
  const blocked = hasBlockedItem();
  if (blocked.blocked) {
    refreshStatus();
    return { synced: 0, failed: 0 };
  }
  
  isSyncing = true;
  refreshStatus();
  
  let synced = 0;
  let failed = 0;
  
  try {
    // Get items to process
    const pending = getPendingItems();
    const retryable = getRetryableItems();
    const allItems = [...pending, ...retryable];
    
    // Sort items by operation kind for proper ordering:
    // 1. week:create first (produces server IDs)
    // 2. week:update second (may depend on resolved IDs)
    // 3. week:publish last (must happen after create/update)
    const sortedItems = sortItemsByPriority(allItems);
    
    for (const item of sortedItems) {
      // Re-check online status and blocking before each item
      if (!isOnline()) break;
      
      const blockedCheck = hasBlockedItem();
      if (blockedCheck.blocked) break;
      
      const success = await processItem(item);
      if (success) {
        synced++;
      } else {
        failed++;
        // If auth failed, stop processing
        const newBlocked = hasBlockedItem();
        if (newBlocked.reason === 'auth') break;
      }
    }
    
  } finally {
    isSyncing = false;
    refreshStatus();
  }
  
  // Schedule retry if there are failed items
  scheduleRetry();
  
  return { synced, failed };
}

/**
 * Sort items by operation priority for correct sync ordering.
 */
function sortItemsByPriority(items: OutboxItem[]): OutboxItem[] {
  const priorityOrder: Record<string, number> = {
    'week:create': 1,
    'week:update': 2,
    'week:publish': 3,
  };
  
  return [...items].sort((a, b) => {
    const priorityA = priorityOrder[a.kind] ?? 2;
    const priorityB = priorityOrder[b.kind] ?? 2;
    
    if (priorityA !== priorityB) {
      return priorityA - priorityB;
    }
    
    // Within same priority, sort by creation time
    return a.createdAt - b.createdAt;
  });
}

/**
 * Schedule a retry based on next retryable item.
 */
function scheduleRetry(): void {
  // Clear existing timeout
  if (retryTimeoutId) {
    clearTimeout(retryTimeoutId);
    retryTimeoutId = null;
  }
  
  // Don't schedule if offline or blocked
  if (!isOnline() || hasBlockedItem().blocked) {
    return;
  }
  
  // Find next retry time
  const items = loadOutbox();
  const retryableItems = items.filter(item => item.status === 'failed_server');
  
  if (retryableItems.length === 0) return;
  
  const now = Date.now();
  const nextRetryAt = Math.min(...retryableItems.map(item => item.nextRetryAt));
  const delay = Math.max(nextRetryAt - now, 1000); // At least 1 second
  
  retryTimeoutId = setTimeout(() => {
    retryTimeoutId = null;
    runSync();
  }, delay);
}

/**
 * Handle online event.
 */
function handleOnline(): void {
  refreshStatus();
  
  // Delay slightly to let network stabilize
  setTimeout(() => {
    if (isOnline()) {
      runSync();
    }
  }, 500);
}

/**
 * Handle offline event.
 */
function handleOffline(): void {
  refreshStatus();
  
  // Clear retry timeout
  if (retryTimeoutId) {
    clearTimeout(retryTimeoutId);
    retryTimeoutId = null;
  }
}

/**
 * Initialize the sync engine.
 * Sets up event listeners and interval polling.
 */
export function initSyncEngine(): void {
  if (initialized || typeof window === 'undefined') return;
  
  initialized = true;
  
  // Listen for online/offline events
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  
  // Poll for pending items every 30 seconds
  syncIntervalId = setInterval(() => {
    if (isOnline() && getPendingCount() > 0 && !hasBlockedItem().blocked) {
      runSync();
    }
  }, 30000);
  
  // Initial status refresh
  refreshStatus();
}

/**
 * Destroy the sync engine.
 * Cleans up event listeners and intervals.
 */
export function destroySyncEngine(): void {
  if (!initialized) return;
  
  if (typeof window !== 'undefined') {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  }
  
  if (syncIntervalId) {
    clearInterval(syncIntervalId);
    syncIntervalId = null;
  }
  
  if (retryTimeoutId) {
    clearTimeout(retryTimeoutId);
    retryTimeoutId = null;
  }
  
  initialized = false;
}

/**
 * Trigger sync immediately (e.g., on manual save).
 */
export function triggerSync(): void {
  runSync();
}

/**
 * Reset auth-blocked items to pending after re-login.
 */
export function resetAuthBlockedItems(): void {
  const items = loadOutbox();
  let changed = false;
  
  for (const item of items) {
    if (item.status === 'failed_auth') {
      updateOutboxItemStatus(item.id, 'pending');
      changed = true;
    }
  }
  
  if (changed) {
    refreshStatus();
    runSync();
  }
}

/**
 * Reset a validation-blocked item after user fixes it.
 * Called when the user edits and re-saves.
 */
export function resetValidationBlockedItem(key: string): void {
  const items = loadOutbox();
  const item = items.find(i => i.key === key && i.status === 'failed_validation');
  
  if (item) {
    // Item will be replaced by upsertOutboxItem when user saves again
    refreshStatus();
  }
}

// ============ Helper for UI ============

/**
 * Get human-readable status message.
 */
export function getStatusMessage(): string {
  return syncStatus.message;
}

/**
 * Get badge class based on current state.
 */
export function getStatusBadgeClass(): string {
  switch (syncStatus.state) {
    case 'idle': return 'status-idle';
    case 'offline': return 'status-offline';
    case 'pending': return 'status-pending';
    case 'syncing': return 'status-syncing';
    case 'auth_required': return 'status-auth';
    case 'fix_needed': return 'status-error';
    default: return '';
  }
}
