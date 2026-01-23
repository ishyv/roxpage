/**
 * ID mapping store for offline-created weeks.
 * Maps placeholder IDs (local:<uuid>) to server-assigned IDs.
 * Used for reconciling local placeholders after sync.
 */

export interface IdMapping {
  serverId: string;
  weekStartISO?: string;
  createdAt: number;
}

export type IdMap = Record<string, IdMapping>;

const IDMAP_KEY = 'admin_idmap_v1';
const IDMAP_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Generate a local placeholder ID.
 */
export function generatePlaceholderId(): string {
  const uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
  return `local:${uuid}`;
}

/**
 * Check if an ID is a local placeholder.
 */
export function isPlaceholderId(id: string): boolean {
  return id.startsWith('local:');
}

/**
 * Load ID mapping from localStorage.
 */
export function loadIdMap(): IdMap {
  if (typeof window === 'undefined') return {};
  
  try {
    const raw = localStorage.getItem(IDMAP_KEY);
    if (!raw) return {};
    
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      localStorage.removeItem(IDMAP_KEY);
      return {};
    }
    
    return parsed as IdMap;
  } catch {
    localStorage.removeItem(IDMAP_KEY);
    return {};
  }
}

/**
 * Save ID mapping to localStorage.
 */
export function saveIdMap(map: IdMap): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(IDMAP_KEY, JSON.stringify(map));
  } catch (e) {
    console.warn('[IdMap] Failed to save:', e);
  }
}

/**
 * Add a mapping from placeholder ID to server ID.
 */
export function addIdMapping(placeholderId: string, serverId: string, weekStartISO?: string): void {
  const map = loadIdMap();
  map[placeholderId] = {
    serverId,
    weekStartISO,
    createdAt: Date.now(),
  };
  saveIdMap(map);
}

/**
 * Get server ID for a placeholder ID, or return the original if not found.
 */
export function resolveId(id: string): string {
  if (!isPlaceholderId(id)) return id;
  
  const map = loadIdMap();
  return map[id]?.serverId ?? id;
}

/**
 * Get the mapping for a placeholder ID.
 */
export function getIdMapping(placeholderId: string): IdMapping | null {
  const map = loadIdMap();
  return map[placeholderId] ?? null;
}

/**
 * Check if a placeholder has been mapped to a server ID.
 */
export function isMapped(placeholderId: string): boolean {
  const map = loadIdMap();
  return placeholderId in map;
}

/**
 * Find placeholder ID by weekStartISO.
 */
export function findPlaceholderByWeekStart(weekStartISO: string): string | null {
  const map = loadIdMap();
  for (const [placeholderId, mapping] of Object.entries(map)) {
    if (mapping.weekStartISO === weekStartISO) {
      return placeholderId;
    }
  }
  return null;
}

/**
 * Remove old mappings (older than TTL).
 */
export function cleanupIdMap(): void {
  const map = loadIdMap();
  const now = Date.now();
  let changed = false;
  
  for (const [id, mapping] of Object.entries(map)) {
    if (now - mapping.createdAt > IDMAP_TTL_MS) {
      delete map[id];
      changed = true;
    }
  }
  
  if (changed) {
    saveIdMap(map);
  }
}

/**
 * Clear all ID mappings.
 */
export function clearIdMap(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(IDMAP_KEY);
}
