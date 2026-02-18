<script lang="ts">
  // Auth handled by AdminAuth component
  import AdminAuth from '$lib/comp/admin/AdminAuth.svelte';
  import { authHeaders, handleAuthFailure as _handleAuthFailure } from '$lib/admin/auth-helpers';
  import GlossLabel from '$lib/comp/admin/GlossLabel.svelte';
  import { loadDraft, saveDraft, clearDraft, debounce, extractEditableDTO, type ScheduleDraft } from '$lib/draft-storage';
  
  // Offline outbox system
  import { 
    upsertOutboxItem, 
    removeOutboxItem, 
    getPendingItems, 
    weekPutKey,
    upsertWeekCreate,
    addWeekPublish,
    hasCreateForWeekStart,
    getCreateItemByPlaceholder,
    type OutboxItem,
    type WeekCreateItem
  } from '$lib/admin/outbox';
  import { 
    getSyncStatus,
    initSyncEngine, 
    destroySyncEngine, 
    triggerSync, 
    setAuthFailureCallback,
    setIdMappedCallback,
    type SyncState,
    type SyncStatus
  } from '$lib/admin/outbox-sync';
  import { isOnline } from '$lib/admin/request';
  import {
    loadCategoriesCache,
    saveCategoriesCache,
    getCachedCategories,
    isCacheStale,
    isCategoryInUse,
    type CachedCategory
  } from '$lib/admin/categories-cache';
  import {
    generatePlaceholderId,
    isPlaceholderId,
    resolveId,
    loadIdMap
  } from '$lib/admin/id-map';
  import {
    ensureWeeksExist,
    clearEnsureGuard,
    getCachedTimezone,
    cacheTimezone,
    type WeekSummary as EnsureWeekSummary,
    type EnsureWeeksOptions
  } from '$lib/admin/ensure-weeks';
  import { onMount, onDestroy } from 'svelte';

  // --- Local UI state for clone modal ---
  let showCloneModal = $state(false);
  let cloneWeekStart = $state('');
  let cloneTimezone = $state('');
  let cloneError = $state('');

  interface StreamSlot {
    title: string;
    time?: string;
    type: string; // Now dynamic category key
  }

  interface ScheduleDay {
    dow: number;
    dayLabel: string;
    dateLabel?: string;
    slots: StreamSlot[];
  }

  interface WeekSummary {
    id: string;
    weekStartISO: string;
    status: 'draft' | 'published';
    updatedAtISO: string;
  }

  interface WeeklySchedule {
    id: string;
    weekStartISO: string;
    timezone: string;
    accuracyRate?: number;
    approxSpawnText?: string;
    days: ScheduleDay[];
    status: 'draft' | 'published';
  }

  interface ScheduleCategory {
    id: string;
    key: string;
    name: string;
    color: string;
    order: number;
    isSystem?: boolean;
  }

  let adminAuth: AdminAuth;
  let authenticated = $state(false);
  let weeks = $state<WeekSummary[]>([]);
  let selectedWeek = $state<WeeklySchedule | null>(null);
  let loading = $state(false);
  let error = $state('');
  let successMsg = $state('');
  let showNewForm = $state(false);
  let newWeekStart = $state('');
  let newWeekStartError = $state('');
  let newTimezone = $state('GMT+8');
  let cloneFromLatest = $state(true);
  
  // Live edit mode for published weeks
  let liveEditMode = $state(false);
  let showLiveEditConfirm = $state(false);
  
  // Auto-publish toggle (persisted in localStorage)
  const AUTO_PUBLISH_KEY = 'admin_auto_publish_v1';
  let autoPublishEnabled = $state(false);
  
  function loadAutoPublishSetting(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem(AUTO_PUBLISH_KEY) === '1';
    } catch { return false; }
  }
  
  function saveAutoPublishSetting(enabled: boolean): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(AUTO_PUBLISH_KEY, enabled ? '1' : '0');
    } catch { /* ignore */ }
  }
  
  function toggleAutoPublish() {
    autoPublishEnabled = !autoPublishEnabled;
    saveAutoPublishSetting(autoPublishEnabled);
    // If just enabled and we have weeks, run the check immediately
    if (autoPublishEnabled && authenticated && weeks.length > 0) {
      checkAutoPublish();
    }
  }
  
  // Draft autosave state
  let hasLocalDraft = $state(false);
  let draftLoaded = $state(false);

  // Sync status - poll from outbox-sync store
  // Using $effect to reactively track status changes
  let currentSyncState = $state<SyncState>('idle');
  let pendingCount = $state(0);
  
  // Sync lifecycle
  onMount(() => {
    // Load persisted auto-publish preference
    autoPublishEnabled = loadAutoPublishSetting();
    
    // Wire auth failure callback to trigger re-login UI
    setAuthFailureCallback(() => {
      adminAuth?.handleAuthFailure?.();
    });
    initSyncEngine();
    // Update UI state when placeholder IDs map to server IDs
    setIdMappedCallback((oldId, newId) => {
      // Update weeks list entries
      weeks = weeks.map(w => w.id === oldId ? { ...w, id: newId } : w);
      // Update selectedWeek id if viewing
      if (selectedWeek && selectedWeek.id === oldId) {
        selectedWeek = { ...selectedWeek, id: newId } as any;
      }
    });
    
    // Poll sync status every 500ms for reactivity
    const statusPollId = setInterval(() => {
      const status = getSyncStatus();
      currentSyncState = status.state;
      pendingCount = status.pendingCount;
    }, 500);
    
    // Re-run ensure weeks when coming back online
    const handleOnline = () => {
      if (authenticated && weeks.length > 0) {
        // Clear the guard to allow re-check after coming online
        clearEnsureGuard();
        // Delay slightly to let network stabilize
        setTimeout(() => {
          if (isOnline()) runEnsureWeeks();
        }, 1000);
      }
    };
    window.addEventListener('online', handleOnline);
    
    return () => {
      clearInterval(statusPollId);
      window.removeEventListener('online', handleOnline);
    };
  });
  
  onDestroy(() => {
    destroySyncEngine();
  });

  // Categories state
  let categories = $state<ScheduleCategory[]>([]);
  let categoryLoading = $state(false);
  let categoryError = $state('');
  let showCategoryForm = $state(false);
  let editingCategory = $state<ScheduleCategory | null>(null);
  let newCategoryName = $state('');
  let newCategoryColor = $state('#2B5CFF');
  
  // Categories cache state (Phase 2)
  let categoriesFromCache = $state(false);  // true if currently showing cached data
  let categoriesCacheStale = $state(false); // true if cache is older than 7 days
  
  // Derived: can mutate categories (online + not degraded + not auth blocked)
  const canMutateCategories = $derived.by(() => {
    if (!isOnline()) return false;
    if (currentSyncState === 'offline') return false;
    if (currentSyncState === 'auth_required') return false;
    return true;
  });
  
  // Derived: tooltip message when mutations are disabled
  const categoryMutationTooltip = $derived.by(() => {
    if (!isOnline() || currentSyncState === 'offline') {
      return 'Offline: reconnect to edit categories';
    }
    if (currentSyncState === 'auth_required') {
      return 'Login required to edit categories';
    }
    return '';
  });
  
  // Derived: category color map for quick lookup
  const categoryColors = $derived.by(() => {
    const map: Record<string, string> = {};
    for (const cat of categories) {
      map[cat.key] = cat.color;
    }
    // Fallback for unknown types
    if (!map['off']) map['off'] = '#95A5A6';
    return map;
  });
  
  // Derived: set of known category keys for quick lookup
  const knownCategoryKeys = $derived.by(() => {
    return new Set(categories.map(cat => cat.key));
  });
  
  /**
   * Check if a category key is known (exists in current categories list).
   */
  function isCategoryKnown(key: string): boolean {
    return knownCategoryKeys.has(key);
  }

  // Derived: categories actually used in the current schedule
  const usedCategories = $derived.by(() => {
    if (!selectedWeek) return [];
    const usedKeys = new Set(selectedWeek.days.flatMap(d => d.slots.map(s => s.type)));
    return categories
      .filter(cat => usedKeys.has(cat.key) && cat.key !== 'off')
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  });


  /**
   * Check if a week's Mon–Sun range includes today.
   * Uses the schedule timezone for accurate day-boundary detection.
   */
  function isCurrentWeek(weekStartISO: string, timezone?: string): boolean {
    const match = weekStartISO.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return false;
    const [, year, month, day] = match;
    const mondayUTC = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
    const sundayUTC = new Date(mondayUTC);
    sundayUTC.setUTCDate(sundayUTC.getUTCDate() + 6);
    // Set sunday to end of day
    sundayUTC.setUTCHours(23, 59, 59, 999);

    const now = new Date();
    // Compare date-only in UTC (conservative: treats today as UTC date)
    const todayStr = now.toISOString().slice(0, 10);
    const monStr = mondayUTC.toISOString().slice(0, 10);
    const sunStr = sundayUTC.toISOString().slice(0, 10);
    return todayStr >= monStr && todayStr <= sunStr;
  }
  
  /**
   * Auto-publish a draft week covering today if the toggle is on.
   * Skips if any week is already published for the current or a later date.
   */
  async function checkAutoPublish() {
    if (!autoPublishEnabled || !authenticated) return;
    
    // Find draft weeks covering today
    const currentDrafts = weeks.filter(
      w => w.status === 'draft' && !isPlaceholderId(w.id) && isCurrentWeek(w.weekStartISO)
    );
    if (currentDrafts.length === 0) return;
    
    // If there's already a published week covering today or later, skip
    const hasActivePublished = weeks.some(
      w => w.status === 'published' && w.weekStartISO >= currentDrafts[0].weekStartISO
    );
    if (hasActivePublished) return;
    
    // Publish the first matching draft
    const target = currentDrafts[0];
    addWeekPublish(target.id);
    successMsg = `📅 Auto-publishing week of ${target.weekStartISO}`;
    setTimeout(() => successMsg = '', 4000);
    if (isOnline()) triggerSync();
  }

  async function loadWeeks() {
    if (!authenticated) return;
    loading = true;
    error = '';
    try {
      const res = await fetch('/api/schedule/weeks', { headers: authHeaders() });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to load');
      weeks = await res.json();
      
      // Auto-ensure weeks exist up to current + 1
      await runEnsureWeeks();
      
      // Auto-publish current week if toggle is on
      await checkAutoPublish();
    } catch (e: any) { error = e.message; }
    finally { loading = false; }
  }
  
  /**
   * Run the ensure-weeks logic to auto-create missing draft weeks.
   * Called after weeks load and when coming back online.
   * Timezone is resolved explicitly (no silent defaults).
   */
  async function runEnsureWeeks() {
    if (!authenticated) return;
    
    // 1. Try to get timezone from currently selected week
    let timezone: string | null = selectedWeek?.timezone ?? null;
    let timezoneSource: string | null = null;
    
    if (timezone) {
      timezoneSource = 'selected';
    } else {
      // 2. Try cached timezone
      timezone = getCachedTimezone();
      if (timezone) {
        timezoneSource = 'cache';
      }
    }
    
    // 3. If no timezone yet and we have weeks, fetch latest week detail
    if (!timezone && weeks.length > 0) {
      const sortedWeeks = [...weeks].sort((a, b) => b.weekStartISO.localeCompare(a.weekStartISO));
      // Prefer published week, else latest
      const targetWeek = sortedWeeks.find(w => w.status === 'published') || sortedWeeks[0];
      
      if (targetWeek && !isPlaceholderId(targetWeek.id)) {
        try {
          const res = await fetch(`/api/schedule/week/${targetWeek.id}`, { headers: authHeaders() });
          if (res.ok) {
            const weekDetail = await res.json() as { timezone?: string; id?: string; weekStartISO?: string };
            const detailTimezone = weekDetail.timezone;
            if (detailTimezone) {
              timezone = detailTimezone;
              timezoneSource = 'fetched';
              // Cache for future use
              cacheTimezone(detailTimezone, weekDetail.id ?? undefined, weekDetail.weekStartISO ?? undefined);
            }
          }
        } catch (e) {
          // Silently continue - will show needsTimezone error below
        }
      }
    }
    
    // 4. If still no timezone, we cannot proceed
    if (!timezone) {
      // Don't auto-create weeks without explicit timezone
      // User must create a week manually first (which sets timezone)
      if (weeks.length === 0) {
        successMsg = '📅 Create your first week to enable auto-creation';
        setTimeout(() => successMsg = '', 5000);
      }
      return;
    }
    
    // Cache timezone from selectedWeek if that's what we used
    if (timezoneSource === 'selected' && selectedWeek?.timezone) {
      cacheTimezone(selectedWeek.timezone, selectedWeek.id, selectedWeek.weekStartISO);
    }
    
    try {
      const result = await ensureWeeksExist(weeks, {
        timezone,
        autoPublish: autoPublishEnabled,
        callbacks: {
          createWeekOnServer: async (weekStartISO: string, tz: string, autoPublish?: boolean) => {
            return fetch('/api/schedule/weeks', {
              method: 'POST',
              headers: authHeaders(),
              body: JSON.stringify({ weekStartISO, timezone: tz, cloneFromLatest: false, autoPublish: !!autoPublish })
            });
          },
          onWeekCreated: (week: EnsureWeekSummary, isLocal: boolean) => {
            // Add to weeks list in sorted position
            const exists = weeks.some(w => w.weekStartISO === week.weekStartISO);
            if (!exists) {
              weeks = [...weeks, week].sort((a, b) => b.weekStartISO.localeCompare(a.weekStartISO));
            }
          },
          onAllCreated: (created: EnsureWeekSummary[], localCount: number) => {
            if (created.length === 0) return;
            
            // Show toast
            if (created.length === 1) {
              successMsg = localCount > 0
                ? `📅 Created empty week for ${created[0].weekStartISO} (pending sync)`
                : `📅 Created empty week for ${created[0].weekStartISO}`;
            } else {
              successMsg = localCount > 0
                ? `📅 Created ${created.length} empty weeks (${localCount} pending sync)`
                : `📅 Created ${created.length} empty weeks`;
            }
            setTimeout(() => successMsg = '', 4000);
          }
        }
      });
      
      // Handle explicit needsTimezone error (shouldn't happen since we guard above, but handle defensively)
      if (result.needsTimezone) {
        successMsg = '📅 Open any week to set timezone for auto-creation';
        setTimeout(() => successMsg = '', 5000);
      }
    } catch (e) {
      // Silently fail - ensure is a convenience feature
      console.warn('[EnsureWeeks] Error:', e);
    }
  }

  async function loadWeek(id: string) {
    if (!authenticated) return;
    loading = true;
    error = '';
    draftLoaded = false;
    hasLocalDraft = false;
    
    // Handle local placeholder weeks - don't fetch from server
    if (isPlaceholderId(id)) {
      // Find in local weeks list and use cached data
      const localWeek = weeks.find(w => w.id === id);
      if (!localWeek) {
        error = 'Local week not found';
        loading = false;
        return;
      }
      
      // Check for a pending create item to get full data
      const createItem = getCreateItemByPlaceholder(id);
      const payload = createItem?.payload as { days?: ScheduleDay[], accuracyRate?: number, approxSpawnText?: string } | undefined;
      
      // Build local week from what we have
      selectedWeek = {
        id: localWeek.id,
        weekStartISO: localWeek.weekStartISO,
        timezone: createItem?.timezone || 'America/New_York',
        accuracyRate: payload?.accuracyRate,
        approxSpawnText: payload?.approxSpawnText,
        days: payload?.days || createEmptyDays(),
        status: 'draft'
      };
      
      // Check for local draft
      const localDraft = loadDraft(id, 'draft');
      if (localDraft) {
        selectedWeek = {
          ...selectedWeek,
          weekStartISO: localDraft.weekStartISO,
          timezone: localDraft.timezone,
          accuracyRate: localDraft.accuracyRate,
          approxSpawnText: localDraft.approxSpawnText,
          days: localDraft.days.map((d, i) => ({
            ...selectedWeek!.days[i],
            ...d
          }))
        };
        hasLocalDraft = true;
        draftLoaded = true;
      }
      
      loading = false;
      return;
    }
    
    // Resolve ID in case it was mapped from a placeholder
    const resolvedId = resolveId(id);
    
    try {
      const res = await fetch(`/api/schedule/week/${resolvedId}`, { headers: authHeaders() });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to load');
      const serverWeek = await res.json();
      
      // Check for local draft
      const mode = serverWeek.status === 'published' ? 'live' : 'draft';
      const localDraft = loadDraft(resolvedId, mode);
      
      if (localDraft) {
        // Apply local draft over server data
        selectedWeek = {
          ...serverWeek,
          weekStartISO: localDraft.weekStartISO,
          timezone: localDraft.timezone,
          accuracyRate: localDraft.accuracyRate,
          approxSpawnText: localDraft.approxSpawnText,
          days: localDraft.days.map((d, i) => ({
            ...serverWeek.days[i],
            ...d
          }))
        };
        hasLocalDraft = true;
        draftLoaded = true;
      } else {
        selectedWeek = serverWeek;
      }
    } catch (e: any) { error = e.message; }
    finally { loading = false; }
  }
  
  /**
   * Get current draft mode based on selected week status.
   */
  function getCurrentDraftMode(): 'live' | 'draft' {
    return selectedWeek?.status === 'published' ? 'live' : 'draft';
  }
  
  /**
   * Save current edits to localStorage (debounced).
   */
  const debouncedSaveDraft = debounce(() => {
    if (!selectedWeek || !canEdit()) return;
    const dto = extractEditableDTO(selectedWeek);
    saveDraft(selectedWeek.id, getCurrentDraftMode(), dto);
    hasLocalDraft = true;
  }, 300);
  
  /**
   * Build the API URL for saving the current week.
   */
  function buildSaveUrl(): string {
    if (!selectedWeek) return '';
    return selectedWeek.status === 'published' && liveEditMode
      ? `/api/schedule/week/${selectedWeek.id}?allowPublished=1`
      : `/api/schedule/week/${selectedWeek.id}`;
  }
  
  /**
   * Build the sanitized payload for saving.
   * Ensures all slots have valid titles and known category types.
   */
  function buildSavePayload() {
    if (!selectedWeek) return null;
    return {
      weekStartISO: selectedWeek.weekStartISO,
      timezone: selectedWeek.timezone,
      accuracyRate: selectedWeek.accuracyRate,
      approxSpawnText: selectedWeek.approxSpawnText,
      days: selectedWeek.days.map(day => ({
        dow: day.dow,
        dayLabel: day.dayLabel || 'Day',
        slots: day.slots.map(slot => ({
          title: slot.title?.trim() || 'TBA',
          time: slot.time || undefined,
          type: isCategoryKnown(slot.type) ? slot.type : 'off'
        }))
      }))
    };
  }
  
  /**
   * Lightweight client-side validation before queuing to outbox.
   * Returns true if the payload is safe to send.
   */
  function isPayloadValid(): boolean {
    if (!selectedWeek) return false;
    if (!selectedWeek.weekStartISO || !selectedWeek.timezone) return false;
    if (!Array.isArray(selectedWeek.days) || selectedWeek.days.length !== 7) return false;
    return true;
  }
  
  /**
   * Queue current edits to outbox (debounced) for eventual sync.
   */
  const debouncedQueueOutbox = debounce(() => {
    if (!selectedWeek || !canEdit()) return;
    // Pre-validate before queuing to outbox to avoid 400s
    if (!isPayloadValid()) return;
    const url = buildSaveUrl();
    const payload = buildSavePayload();
    if (!url || !payload) return;
    
    const key = weekPutKey(selectedWeek.id, getCurrentDraftMode());
    upsertOutboxItem(key, url, 'PUT', payload);
    
    // Trigger sync if online
    if (isOnline()) {
      triggerSync();
    }
  }, 500); // Slightly longer debounce for outbox to coalesce rapid edits
  
  /**
   * Trigger draft autosave on any edit.
   * Also queues to outbox for eventual sync.
   */
  function onFieldChange() {
    debouncedSaveDraft();
    debouncedQueueOutbox();
  }
  
  /**
   * Discard local draft and reload from server.
   */
  function discardLocalDraft() {
    if (!selectedWeek) return;
    clearDraft(selectedWeek.id, getCurrentDraftMode());
    hasLocalDraft = false;
    draftLoaded = false;
    loadWeek(selectedWeek.id);
  }
  
  /**
   * Clear draft for current week (called on successful save).
   */
  function clearCurrentDraft() {
    if (!selectedWeek) return;
    clearDraft(selectedWeek.id, getCurrentDraftMode());
    hasLocalDraft = false;
    draftLoaded = false;
  }

  async function createWeek() {
    if (!authenticated || !newWeekStart || !newTimezone) return;
    
    // Validate before submitting
    validateNewWeekStart();
    if (newWeekStartError) {
      error = newWeekStartError;
      return;
    }
    
    // Check if we already have a pending create for this week
    if (hasCreateForWeekStart(newWeekStart)) {
      error = 'A week for this date is already pending creation';
      return;
    }
    
    loading = true;
    error = '';
    
    // Prepare create payload
    const createPayload = {
      cloneFromLatest
    };
    
    // If offline, create locally with placeholder
    if (!isOnline()) {
      const placeholderId = generatePlaceholderId();
      
      // Queue the create operation
      upsertWeekCreate(placeholderId, newWeekStart, newTimezone, createPayload);
      
      // Create local placeholder week
      const placeholderWeek: WeekSummary = {
        id: placeholderId,
        weekStartISO: newWeekStart,
        status: 'draft',
        updatedAtISO: new Date().toISOString()
      };
      
      // Add to weeks list
      weeks = [...weeks, placeholderWeek];
      
      // Reset form
      showNewForm = false;
      newWeekStart = '';
      
      // Select the placeholder
      selectedWeek = {
        id: placeholderId,
        weekStartISO: placeholderWeek.weekStartISO,
        timezone: newTimezone,
        days: cloneFromLatest ? createClonedDays() : createEmptyDays(),
        status: 'draft'
      };
      
      successMsg = 'Week created locally — will sync when online';
      setTimeout(() => successMsg = '', 4000);
      loading = false;
      return;
    }
    
    // Online path - attempt direct creation
    try {
      const res = await fetch('/api/schedule/weeks', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ weekStartISO: newWeekStart, timezone: newTimezone, cloneFromLatest })
      });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to create');
      const created = await res.json();
      showNewForm = false;
      newWeekStart = '';
      await loadWeeks();
      await loadWeek(created.id);
      successMsg = 'Week created!';
      setTimeout(() => successMsg = '', 3000);
    } catch (e: any) { 
      // On network error, fall back to offline flow
      if (e.message.includes('fetch') || e.message.includes('network') || e.name === 'TypeError') {
        const placeholderId = generatePlaceholderId();
        upsertWeekCreate(placeholderId, newWeekStart, newTimezone, createPayload);
        
        const placeholderWeek: WeekSummary = {
          id: placeholderId,
          weekStartISO: newWeekStart,
          status: 'draft',
          updatedAtISO: new Date().toISOString()
        };
        weeks = [...weeks, placeholderWeek];
        showNewForm = false;
        newWeekStart = '';
        
        selectedWeek = {
          id: placeholderId,
          weekStartISO: placeholderWeek.weekStartISO,
          timezone: newTimezone,
          days: cloneFromLatest ? createClonedDays() : createEmptyDays(),
          status: 'draft'
        };
        
        successMsg = 'Week created locally — will sync when online';
        setTimeout(() => successMsg = '', 4000);
      } else {
        error = e.message;
      }
    }
    finally { loading = false; }
  }
  
  /**
   * Create empty days structure for a new week.
   * Uses dow 0-6 (0=Monday, 6=Sunday) to match server validation.
   */
  function createEmptyDays(): ScheduleDay[] {
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return dayLabels.map((label, i) => ({
      dow: i,
      dayLabel: label,
      slots: [{ title: 'TBA', time: '', type: 'off' }]
    }));
  }
  
  /**
   * Create cloned days from the latest published week (if available locally).
   */
  function createClonedDays(): ScheduleDay[] {
    // Find the latest published week in our local weeks list
    const published = weeks.filter(w => w.status === 'published');
    if (published.length === 0) {
      return createEmptyDays();
    }
    // Just return empty for now - actual clone happens on server
    // This is a fallback for offline creation
    return createEmptyDays();
  }

  async function saveWeek() {
    if (!authenticated || !selectedWeek) return;
    // For published weeks, require live edit mode
    if (selectedWeek.status === 'published' && !liveEditMode) return;
    
    const payload = buildSavePayload();
    if (!payload) return;
    
    // Always save to localStorage first
    const dto = extractEditableDTO(selectedWeek);
    saveDraft(selectedWeek.id, getCurrentDraftMode(), dto);
    hasLocalDraft = true;
    
    // Handle placeholder weeks - update the create item instead of PUT
    if (isPlaceholderId(selectedWeek.id)) {
      // Get existing create item
      const createItem = getCreateItemByPlaceholder(selectedWeek.id);
      if (createItem) {
        // Update the create item with new payload
        upsertWeekCreate(
          selectedWeek.id,
          createItem.weekStartISO,
          createItem.timezone,
          { ...createItem.payload as object, ...payload },
          createItem.cloneFromWeekId
        );
      }
      
      successMsg = '📴 Saved locally — will sync when online';
      setTimeout(() => successMsg = '', 4000);
      return;
    }
    
    const url = buildSaveUrl();
    if (!url) return;
    
    const key = weekPutKey(selectedWeek.id, getCurrentDraftMode());
    
    // Queue to outbox
    upsertOutboxItem(key, url, 'PUT', payload, selectedWeek.id);
    
    // If offline, show queued message
    if (!isOnline()) {
      successMsg = '📴 Saved locally — will sync when online';
      setTimeout(() => successMsg = '', 4000);
      return;
    }
    
    // If online, attempt immediate sync
    loading = true;
    error = '';
    try {
      const res = await fetch(url, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) {
        const data = await res.json();
        // Show detailed validation errors if available
        const details = data.details ?? data.error?.details;
        if (details && Array.isArray(details) && details.length > 0) {
          const firstErr = details[0];
          const prefix = data.error?.message ?? data.error ?? 'Validation failed';
          throw new Error(`${prefix}: ${firstErr.field} - ${firstErr.message}`);
        }
        // Extract message from unified or legacy format
        const msg = data.error?.message ?? (typeof data.error === 'string' ? data.error : null) ?? 'Save failed';
        throw new Error(msg);
      }
      // Success - remove from outbox and clear draft
      removeOutboxItem(key);
      selectedWeek = await res.json();
      await loadWeeks();
      clearCurrentDraft();
      successMsg = liveEditMode ? 'Live changes saved!' : 'Saved!';
      setTimeout(() => successMsg = '', 3000);
    } catch (e: any) { 
      // On network error, keep in outbox for retry
      if (e.message.includes('fetch') || e.message.includes('network') || e.name === 'TypeError') {
        successMsg = '📴 Saved locally — will retry when online';
        setTimeout(() => successMsg = '', 4000);
      } else {
        error = e.message;
      }
    }
    finally { loading = false; }
  }
  
  async function cloneToDraft() {
    if (!authenticated || !selectedWeek) return;
    // Open modal with defaults
    cloneError = '';
    cloneWeekStart = nextMonday(selectedWeek.weekStartISO);
    cloneTimezone = selectedWeek.timezone || newTimezone || 'UTC';
    showCloneModal = true;
  }

  function confirmClone() {
    if (!selectedWeek) { showCloneModal = false; return; }
    // Validate Monday and uniqueness
    if (!isMondayISO(cloneWeekStart)) {
      cloneError = 'Choose a Monday date (YYYY-MM-DD).';
      return;
    }
    if (weeks.some(w => w.weekStartISO === cloneWeekStart)) {
      cloneError = 'A week already exists for this date.';
      return;
    }
    // Proceed to create placeholder clone
    const placeholderId = generatePlaceholderId();
    const clonePayload = {
      days: JSON.parse(JSON.stringify(selectedWeek.days)),
      accuracyRate: selectedWeek.accuracyRate,
      approxSpawnText: selectedWeek.approxSpawnText
    };
    upsertWeekCreate(
      placeholderId,
      cloneWeekStart,
      cloneTimezone || selectedWeek.timezone,
      clonePayload,
      isPlaceholderId(selectedWeek.id) ? undefined : selectedWeek.id
    );
    const placeholderWeek: WeekSummary = {
      id: placeholderId,
      weekStartISO: cloneWeekStart,
      status: 'draft',
      updatedAtISO: new Date().toISOString()
    };
    weeks = [...weeks, placeholderWeek];
    selectedWeek = {
      id: placeholderId,
      weekStartISO: cloneWeekStart,
      timezone: cloneTimezone || selectedWeek.timezone,
      accuracyRate: selectedWeek.accuracyRate,
      approxSpawnText: selectedWeek.approxSpawnText,
      days: JSON.parse(JSON.stringify(selectedWeek.days)),
      status: 'draft'
    };
    liveEditMode = false;
    showCloneModal = false;
    successMsg = 'Cloned as new draft (queued)';
    setTimeout(() => successMsg = '', 3000);
    // Kick sync if online
    if (isOnline()) triggerSync();
  }
  function cancelClone() { showCloneModal = false; }

  function isMondayISO(iso: string): boolean {
    const d = new Date(iso + 'T00:00:00Z');
    // getUTCDay: 1 = Monday
    return !isNaN(d.getTime()) && d.getUTCDay() === 1;
  }
  function nextMonday(fromISO: string): string {
    const d = new Date(fromISO + 'T00:00:00Z');
    if (isNaN(d.getTime())) return fromISO;
    const day = d.getUTCDay();
    const delta = (8 - (day || 7));
    d.setUTCDate(d.getUTCDate() + delta);
    return d.toISOString().slice(0, 10);
  }
  
  function enableLiveEdit() {
    showLiveEditConfirm = true;
  }
  
  function confirmLiveEdit() {
    liveEditMode = true;
    showLiveEditConfirm = false;
  }
  
  function cancelLiveEdit() {
    showLiveEditConfirm = false;
  }
  
  function exitLiveEdit() {
    if (selectedWeek && hasLocalDraft) {
      if (!confirm('Discard unsaved local changes?')) return;
      clearDraft(selectedWeek.id, 'live');
    }
    liveEditMode = false;
    hasLocalDraft = false;
    draftLoaded = false;
    if (selectedWeek) loadWeek(selectedWeek.id); // Reload to discard unsaved changes
  }

  async function publishWeek() {
    if (!authenticated || !selectedWeek) return;
    // Block publishing placeholder weeks — they must be synced to get a real server ID first
    if (isPlaceholderId(selectedWeek.id)) {
      error = 'This week must be synced to the server before publishing. Wait for sync or go online.';
      setTimeout(() => error = '', 5000);
      return;
    }
    if (!confirm('Publish this schedule? It will become live.')) return;
    error = '';
    // Queue publish via outbox and trigger sync; do not flip UI to published
    addWeekPublish(selectedWeek.id);
    successMsg = 'Publish queued';
    setTimeout(() => successMsg = '', 3000);
    if (isOnline()) triggerSync();
  }

  async function deleteWeek() {
    if (!authenticated || !selectedWeek || selectedWeek.status === 'published') return;
    if (!confirm('Delete this draft?')) return;
    loading = true;
    error = '';
    try {
      const res = await fetch(`/api/schedule/week/${selectedWeek.id}`, {
        method: 'DELETE', headers: authHeaders()
      });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed');
      selectedWeek = null;
      await loadWeeks();
      successMsg = 'Deleted!';
      setTimeout(() => successMsg = '', 3000);
    } catch (e: any) { error = e.message; }
    finally { loading = false; }
  }
  function canEdit() {
    if (!selectedWeek) return false;
    return selectedWeek.status === 'draft' || liveEditMode;
  }
  
  function addSlot(di: number) {
    if (!canEdit()) return;
    selectedWeek!.days[di].slots = [...selectedWeek!.days[di].slots, { title: '', time: '', type: 'off' }];
    onFieldChange();
  }

  function removeSlot(di: number, si: number) {
    if (!canEdit()) return;
    if (selectedWeek!.days[di].slots.length > 1) {
      selectedWeek!.days[di].slots = selectedWeek!.days[di].slots.filter((_, i) => i !== si);
      onFieldChange();
    }
  }

  // ========== CATEGORY FUNCTIONS ==========
  
  /**
   * Load categories with cache-first strategy (Phase 2).
   * 1. Load from cache immediately if available
   * 2. If online, refresh from server in background
   * 3. Update cache on successful refresh
   */
  async function loadCategories() {
    if (!authenticated) return;
    
    // Step 1: Load from cache immediately
    const cached = getCachedCategories();
    if (cached && cached.length > 0) {
      categories = cached as ScheduleCategory[];
      categoriesFromCache = true;
      categoriesCacheStale = isCacheStale();
    }
    
    // Step 2: If offline, show cache-only message and stop
    if (!isOnline()) {
      if (cached && cached.length > 0) {
        // Already loaded from cache above
        if (!categoryError) {
          // One-time toast for cached categories
          successMsg = '📴 Using cached categories (offline)';
          setTimeout(() => successMsg = '', 3000);
        }
      } else {
        categoryError = 'Offline and no cached categories available';
      }
      categoryLoading = false;
      return;
    }
    
    // Step 3: Try to refresh from server
    categoryLoading = true;
    try {
      const res = await fetch('/api/schedule/categories', { headers: authHeaders() });
      if (await handleAuthFailure(res)) {
        // Auth failed but we may have cache
        if (!cached || cached.length === 0) {
          categoryError = 'Authentication required';
        }
        return;
      }
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to load categories');
      
      const serverCategories = await res.json();
      categories = serverCategories;
      categoriesFromCache = false;
      categoriesCacheStale = false;
      
      // Update cache
      saveCategoriesCache(serverCategories);
      
    } catch (e: any) {
      // Server unreachable but we have cache
      if (cached && cached.length > 0) {
        categoriesFromCache = true;
        successMsg = '📴 Using cached categories (server unreachable)';
        setTimeout(() => successMsg = '', 3000);
      } else {
        categoryError = e.message;
      }
    } finally {
      categoryLoading = false;
    }
  }
  
  /**
   * Guard for category mutations - shows toast and returns false if blocked.
   */
  function checkCategoryMutationAllowed(): boolean {
    if (!canMutateCategories) {
      if (!isOnline() || currentSyncState === 'offline') {
        error = "Can't modify categories while offline. Reconnect to continue.";
      } else if (currentSyncState === 'auth_required') {
        error = 'Session expired. Please re-login to modify categories.';
      }
      setTimeout(() => error = '', 4000);
      return false;
    }
    return true;
  }

  async function createCategory() {
    if (!authenticated || !newCategoryName.trim()) return;
    if (!checkCategoryMutationAllowed()) return;
    
    categoryLoading = true;
    categoryError = '';
    try {
      const res = await fetch('/api/schedule/categories', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ name: newCategoryName.trim(), color: newCategoryColor })
      });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || data.details?.join(', ') || 'Failed to create');
      }
      await loadCategories();
      showCategoryForm = false;
      newCategoryName = '';
      newCategoryColor = '#2B5CFF';
      successMsg = 'Category created!';
      setTimeout(() => successMsg = '', 3000);
    } catch (e: any) { categoryError = e.message; }
    finally { categoryLoading = false; }
  }

  async function updateCategorySubmit() {
    if (!authenticated || !editingCategory) return;
    if (!checkCategoryMutationAllowed()) return;
    
    categoryLoading = true;
    categoryError = '';
    try {
      const res = await fetch(`/api/schedule/categories/${editingCategory.id}`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ name: editingCategory.name, color: editingCategory.color })
      });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update');
      }
      await loadCategories();
      editingCategory = null;
      successMsg = 'Category updated!';
      setTimeout(() => successMsg = '', 3000);
    } catch (e: any) { categoryError = e.message; }
    finally { categoryLoading = false; }
  }

  async function deleteCategory(cat: ScheduleCategory) {
    if (!authenticated || cat.isSystem) return;
    if (!checkCategoryMutationAllowed()) return;
    
    // Phase 2: Check if category is in use locally before deleting
    const usage = isCategoryInUse(cat.key);
    if (usage.inUse) {
      const draftCount = usage.usages.filter(u => u.source === 'draft').length;
      const outboxCount = usage.usages.filter(u => u.source === 'outbox').length;
      
      let usageMsg = 'Category is used in ';
      const parts: string[] = [];
      if (draftCount > 0) parts.push(`${draftCount} local draft${draftCount > 1 ? 's' : ''}`);
      if (outboxCount > 0) parts.push(`${outboxCount} pending change${outboxCount > 1 ? 's' : ''}`);
      usageMsg += parts.join(' and ') + '. Remove it from schedules first.';
      
      error = usageMsg;
      setTimeout(() => error = '', 5000);
      return;
    }
    
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    
    categoryLoading = true;
    categoryError = '';
    try {
      const res = await fetch(`/api/schedule/categories/${cat.id}`, {
        method: 'DELETE', headers: authHeaders()
      });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete');
      }
      await loadCategories();
      successMsg = 'Category deleted!';
      setTimeout(() => successMsg = '', 3000);
    } catch (e: any) { categoryError = e.message; }
    finally { categoryLoading = false; }
  }

  function startEditCategory(cat: ScheduleCategory) {
    if (!canMutateCategories) {
      checkCategoryMutationAllowed();
      return;
    }
    editingCategory = { ...cat };
  }

  function cancelEditCategory() {
    editingCategory = null;
  }

  function getCategoryColor(key: string): string {
    return categoryColors[key] || categoryColors['off'] || '#95A5A6';
  }

  // ========== OUTBOX-AWARE BADGE HELPERS ==========
  function hasPublishPendingFor(weekId: string): boolean {
    const resolved = resolveId(weekId);
    return getPendingItems().some(i => i.kind === 'week:publish' && (i as any).weekId && resolveId((i as any).weekId) === resolved);
  }
  function hasPendingOpsFor(week: WeekSummary): boolean {
    const resolved = resolveId(week.id);
    const items = getPendingItems();
    return items.some(i => {
      if (i.kind === 'week:update') return resolveId((i as any).weekId) === resolved;
      if (i.kind === 'week:publish') return resolveId((i as any).weekId) === resolved;
      if (i.kind === 'week:create') return (i as any).weekStartISO === week.weekStartISO;
      return false;
    });
  }

  // ========== DATE UTILITIES (UTC-SAFE) ==========
  /**
   * Parse YYYY-MM-DD string into UTC Date to avoid timezone off-by-one bugs.
   */
  function parseISODate(isoString: string): Date | null {
    const match = isoString.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const [, year, month, day] = match;
    return new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
  }

  /**
   * Add days to a UTC date.
   */
  function addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setUTCDate(result.getUTCDate() + days);
    return result;
  }

  /**
   * Format date as "Mon DD" (e.g. "Jan 20").
   */
  function formatDayDate(date: Date): string {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[date.getUTCMonth()]} ${date.getUTCDate()}`;
  }

  /**
   * Compute the date for a specific day of the week based on weekStartISO and dow.
   */
  function computeDayDate(weekStartISO: string, dow: number): string {
    const weekStart = parseISODate(weekStartISO);
    if (!weekStart) return '—';
    const dayDate = addDays(weekStart, dow);
    return formatDayDate(dayDate);
  }

  /**
   * Check if a YYYY-MM-DD date string is a Monday (UTC-safe).
   */
  function isMondayUTC(isoString: string): boolean {
    const match = isoString.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return false;
    const [, year, month, day] = match;
    const date = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day)));
    return date.getUTCDay() === 1; // 1 = Monday
  }

  /**
   * Validate the new week start date when it changes.
   */
  function validateNewWeekStart() {
    newWeekStartError = '';
    if (!newWeekStart) return;
    
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newWeekStart)) {
      newWeekStartError = 'Invalid date format';
      return;
    }
    
    if (!isMondayUTC(newWeekStart)) {
      newWeekStartError = 'Week start must be a Monday';
      return;
    }
  }

  function handleConnect() {
    authenticated = true;
    loadWeeks();
    loadCategories();
  }

  function handleDisconnect() {
    authenticated = false;
    weeks = [];
    selectedWeek = null;
    categories = [];
  }

  async function handleAuthFailure(res: Response): Promise<boolean> {
    return _handleAuthFailure(res, adminAuth);
  }
  
  // Reset live edit mode when selecting a different week
  $effect(() => {
    if (selectedWeek) {
      liveEditMode = false;
    }
  });
</script>

<!-- Live Edit Confirmation Modal -->
{#if showLiveEditConfirm}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_noninteractive_element_interactions -->
  <div class="modal-overlay" role="dialog" aria-modal="true" tabindex="-1" onclick={(e) => e.target === e.currentTarget && cancelLiveEdit()} onkeydown={(e) => e.key === 'Escape' && cancelLiveEdit()}>
    <div class="modal-card paper-surface depth-2" role="document">
      <div class="modal-header">
        <span class="modal-stamp">⚠ CAUTION</span>
        <h3 class="font-serif">Edit Published Schedule</h3>
      </div>
      <div class="modal-body font-sans">
        <p><strong>Warning:</strong> You are about to edit a live schedule.</p>
        <p>Changes will affect the public site <em>immediately</em> upon saving.</p>
        <p class="modal-hint">Consider using "Clone to Draft" instead for safer editing.</p>
      </div>
      <div class="modal-actions">
        <button class="btn-secondary" onclick={cancelLiveEdit}>Cancel</button>
        <button class="btn-danger" onclick={confirmLiveEdit}>Enable Live Edit</button>
      </div>
    </div>
  </div>
{/if}

<!-- Clone Modal -->
{#if showCloneModal}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_noninteractive_element_interactions -->
  <div class="modal-overlay" role="dialog" aria-modal="true" tabindex="-1" onclick={(e) => e.target === e.currentTarget && cancelClone()} onkeydown={(e) => e.key === 'Escape' && cancelClone()}>
    <div class="modal-card paper-surface depth-2" role="document">
      <div class="modal-header">
        <h3 class="font-serif">Clone to New Week</h3>
      </div>
      <div class="modal-body font-sans">
        <div class="form-row">
          <label for="clone-week-start">New week start (Monday)</label>
          <input id="clone-week-start" type="date" bind:value={cloneWeekStart} />
        </div>
        <div class="form-row">
          <label for="clone-timezone">Timezone</label>
          <input id="clone-timezone" type="text" bind:value={cloneTimezone} placeholder="e.g. GMT+8 or UTC" />
        </div>
        {#if cloneError}
          <div class="alert alert-error">{cloneError}</div>
        {/if}
      </div>
      <div class="modal-actions">
        <button class="btn-secondary" onclick={cancelClone}>Cancel</button>
        <button class="btn-primary" onclick={confirmClone}>Clone</button>
      </div>
    </div>
  </div>
{/if}

<div class="schedule-admin paper-grain">
  <!-- Header -->
  <header class="admin-header">
    <div class="header-content">
      <h1 class="font-serif">
        <GlossLabel primary="Schedule Ledger" gloss="Weekly Planner" className="font-serif" />
      </h1>
      <p class="header-subtitle font-sans">Weekly broadcast planning</p>
    </div>
    <div class="header-ornament"></div>
  </header>

  <AdminAuth bind:this={adminAuth} onConnect={handleConnect} onDisconnect={handleDisconnect}>
    {#snippet children()}
      {#if error}<div class="alert alert-error paper-surface">{error}</div>{/if}
      {#if successMsg}<div class="alert alert-success paper-surface">{successMsg}</div>{/if}

      <div class="content-grid">
      <!-- Weeks Panel (Book Spines) -->
      <aside class="weeks-panel paper-surface depth-1">
        <div class="panel-header">
          <h2 class="font-serif">
            <GlossLabel primary="Volumes" gloss="Weeks (Mon-Sun)" className="font-serif" />
          </h2>
          <button class="btn-primary btn-sm" onclick={() => showNewForm = !showNewForm}>
            {showNewForm ? '✕' : '+ New'}
          </button>
        </div>
        
        <!-- Auto-publish toggle -->
        <label class="auto-publish-toggle font-sans">
          <input type="checkbox" checked={autoPublishEnabled} onchange={toggleAutoPublish} />
          <span class="toggle-label" title="Draft weeks are automatically published when they cover the current Monday">Auto-publish current week</span>
        </label>

        {#if showNewForm}
          <div class="new-form">
            <label class="form-label font-sans">
              <span>Week Start (Monday)</span>
              <input 
                type="date" 
                bind:value={newWeekStart} 
                onchange={validateNewWeekStart}
                class="admin-input" 
                class:input-error={newWeekStartError}
              />
              {#if newWeekStartError}
                <span class="field-error">{newWeekStartError}</span>
              {/if}
            </label>
            <label class="form-label font-sans">
              <span>Timezone</span>
              <input type="text" bind:value={newTimezone} class="admin-input" />
            </label>
            <label class="form-checkbox font-sans">
              <input type="checkbox" bind:checked={cloneFromLatest} />
              <span>Clone from latest published</span>
            </label>
            <button class="btn-primary" onclick={createWeek} disabled={loading || !newWeekStart || !!newWeekStartError}>
              Create Volume
            </button>
          </div>
        {/if}

        <ul class="weeks-list">
          {#each weeks as week}
            {@const isLocal = isPlaceholderId(week.id)}
            {@const hasPublishQueued = hasPublishPendingFor(week.id)}
            {@const hasPending = hasPendingOpsFor(week)}
            <li class="week-spine" class:active={selectedWeek?.id === week.id} class:published={week.status === 'published'} class:local={isLocal}>
              <button onclick={() => loadWeek(week.id)}>
                <span class="spine-date font-serif">{week.weekStartISO}</span>
                <span class="spine-badge" class:pub={week.status === 'published'} class:local={isLocal} class:syncing={currentSyncState === 'syncing' && hasPending}>
                  {#if hasPublishQueued}
                    PUBLISH QUEUED
                  {:else if hasPending}
                    <span class="badge-text" data-short="PENDING">PENDING SYNC</span>
                  {:else if isLocal}
                    LOCAL
                  {:else if week.status === 'published'}
                    LIVE
                  {:else}
                    DRAFT
                  {/if}
                </span>
              </button>
            </li>
          {/each}
          {#if weeks.length === 0}
            <li class="empty-state font-sans">No volumes yet</li>
          {/if}
        </ul>
      </aside>

      <!-- Editor Panel -->
      <main class="editor-panel paper-surface depth-2">
        {#if selectedWeek}
          <!-- Editor Header -->
          <div class="editor-header">
            <div class="editor-title">
              <h2 class="font-serif">
                Week of {selectedWeek.weekStartISO}
              </h2>
              <span class="status-badge" class:published={selectedWeek.status === 'published'} class:live-edit={liveEditMode}>
                {#if liveEditMode}
                  🔴 LIVE EDITING
                {:else if selectedWeek.status === 'published'}
                  ◆ Published
                {:else}
                  ◇ Draft
                {/if}
              </span>
              <!-- Sync Status Pill -->
              {#if currentSyncState !== 'idle'}
                <span class="sync-status-pill" class:offline={currentSyncState === 'offline'} class:pending={currentSyncState === 'pending'} class:syncing={currentSyncState === 'syncing'} class:auth-required={currentSyncState === 'auth_required'} class:fix-needed={currentSyncState === 'fix_needed'}>
                  {#if currentSyncState === 'offline'}
                    📴 Offline
                  {:else if currentSyncState === 'syncing'}
                    ⟳ Syncing...
                  {:else if currentSyncState === 'pending'}
                    ● {pendingCount} pending
                  {:else if currentSyncState === 'auth_required'}
                    🔑 Auth required
                  {:else if currentSyncState === 'fix_needed'}
                    ⚠ Fix needed
                  {/if}
                </span>
              {/if}
            </div>
            
            <div class="editor-actions">
              {#if selectedWeek.status === 'draft'}
                <button class="btn-secondary" onclick={saveWeek} disabled={loading}>Save Draft</button>
                <button class="btn-primary btn-publish" onclick={publishWeek} disabled={loading}>
                  <span class="publish-icon">◆</span> Publish
                </button>
                <button class="btn-danger btn-sm" onclick={deleteWeek} disabled={loading}>Delete</button>
              {:else}
                <!-- Published week actions -->
                {#if liveEditMode}
                  <button class="btn-primary" onclick={saveWeek} disabled={loading}>Save Live Changes</button>
                  <button class="btn-secondary" onclick={exitLiveEdit}>Exit Live Edit</button>
                {:else}
                  <button class="btn-secondary" onclick={cloneToDraft} disabled={loading}>
                    Clone to Draft
                  </button>
                  <button class="btn-danger" onclick={enableLiveEdit} disabled={loading}>
                    Edit Published
                  </button>
                {/if}
              {/if}
            </div>
          </div>
          
          <!-- Published Banner -->
          {#if selectedWeek.status === 'published' && !liveEditMode}
            <div class="published-banner paper-surface">
              <div class="banner-content">
                <span class="banner-icon">📖</span>
                <div class="banner-text">
                  <strong class="font-serif">This schedule is live</strong>
                  <span class="font-sans">Visible on the public site. Clone to make changes safely.</span>
                </div>
              </div>
            </div>
          {/if}
          
          <!-- Live Edit Warning Banner -->
          {#if liveEditMode}
            <div class="live-edit-banner">
              <span class="live-dot"></span>
              <span class="font-sans"><strong>Live Edit Mode</strong> — Changes will affect the public site immediately</span>
            </div>
          {/if}
          
          <!-- Local Draft Indicator -->
          {#if hasLocalDraft && canEdit()}
            <div class="local-draft-banner">
              <span class="draft-icon">💾</span>
              <span class="font-sans">
                {#if draftLoaded}
                  <strong>Unsaved local draft loaded</strong> — Changes restored from browser storage
                {:else}
                  <strong>Unsaved changes</strong> — Auto-saved locally
                {/if}
              </span>
              <button class="btn-discard" onclick={discardLocalDraft}>Discard local draft</button>
            </div>
          {/if}

          <!-- Meta Fields -->
          <div class="meta-section">
            <h3 class="section-title font-serif">Schedule Details</h3>
            <div class="meta-fields">
              <label class="form-label font-sans">
                <span>Timezone</span>
                <input type="text" bind:value={selectedWeek.timezone} disabled={!canEdit()} oninput={onFieldChange} class="admin-input" />
              </label>
              <label class="form-label font-sans">
                <span>Accuracy Rate (0-1)</span>
                <input type="number" step="0.01" min="0" max="1" bind:value={selectedWeek.accuracyRate} disabled={!canEdit()} oninput={onFieldChange} class="admin-input" />
              </label>
              <label class="form-label font-sans">
                <span>Spawn Text</span>
                <input type="text" bind:value={selectedWeek.approxSpawnText} disabled={!canEdit()} oninput={onFieldChange} class="admin-input" />
              </label>
            </div>
          </div>

          <!-- Days Grid -->
          <div class="days-section">
            <h3 class="section-title font-serif">Weekly Entries</h3>
            <div class="days-grid">
              {#each selectedWeek.days as day, di}
                <div class="day-card paper-surface depth-1">
                  <div class="day-header">
                    <span class="day-name font-serif">{day.dayLabel}</span>
                    <span class="day-date-label" title="{selectedWeek.weekStartISO} + {day.dow} days">
                      {computeDayDate(selectedWeek.weekStartISO, day.dow)}
                    </span>
                  </div>
                  <div class="slots-list">
                    {#each day.slots as slot, si}
                      <div class="slot-entry group" style="--slot-accent: {getCategoryColor(slot.type)}">
                        <div class="slot-accent"></div>
                        <div class="slot-fields">
                          <div class="field-wrap field-title">
                            <span class="field-tab" aria-hidden="true">TITLE</span>
                            <input 
                              type="text" 
                              bind:value={slot.title} 
                              placeholder="Activity title" 
                              disabled={!canEdit()} 
                              oninput={onFieldChange}
                              class="admin-input slot-title-input" 
                              aria-label="Title"
                            />
                          </div>
                          <div class="slot-meta">
                            <div class="field-wrap field-time">
                              <span class="field-tab" aria-hidden="true">TIME</span>
                              <input 
                                type="text" 
                                bind:value={slot.time} 
                                placeholder="Time" 
                                disabled={!canEdit()} 
                                oninput={onFieldChange}
                                class="admin-input time-input" 
                                aria-label="Time"
                              />
                            </div>
                            <div class="field-wrap field-category" class:field-unknown={!isCategoryKnown(slot.type)}>
                              <span class="field-tab field-tab-cat" aria-hidden="true">
                                <span class="tab-full">CATEGORY</span>
                                <span class="tab-short">CAT</span>
                              </span>
                              <select bind:value={slot.type} disabled={!canEdit()} onchange={onFieldChange} class="admin-select type-select" class:select-unknown={!isCategoryKnown(slot.type)} aria-label="Category">
                                {#if !isCategoryKnown(slot.type)}
                                  <option value={slot.type} class="option-unknown">⚠ Unknown ({slot.type})</option>
                                {/if}
                                {#each categories as cat}
                                  <option value={cat.key}>{cat.name}</option>
                                {/each}
                              </select>
                              {#if !isCategoryKnown(slot.type)}
                                <span class="unknown-badge" title="Category not found in cache">⚠</span>
                              {/if}
                            </div>
                            {#if canEdit() && day.slots.length > 1}
                              <button class="btn-icon" onclick={() => removeSlot(di, si)} title="Remove slot">×</button>
                            {/if}
                          </div>
                        </div>
                      </div>
                    {/each}
                    {#if canEdit()}
                      <button class="btn-add-slot" onclick={() => addSlot(di)}>+ Add entry</button>
                    {/if}
                  </div>
                </div>
              {/each}
            </div>
          </div>
          
          <!-- Legend -->
          <div class="legend-section">
            <!-- This legend section should display the categories being used in current schedule -->
            {#each usedCategories as cat}
              <span class="legend-item">
                <span class="legend-dot" style="background: {cat.color}"></span>
                {cat.name}
              </span>
            {/each}
          </div>
        {:else}
          <div class="empty-editor">
            <div class="empty-icon">📋</div>
            <p class="font-serif">Select a volume from the shelf</p>
            <p class="font-sans empty-hint">or create a new one to begin</p>
          </div>
        {/if}
      </main>

      <!-- Categories Sidebar (Right) -->
      <aside class="categories-panel paper-surface depth-1">
        <div class="panel-header">
          <div class="panel-title-row">
            <h2 class="font-serif">Categories</h2>
            {#if categoriesFromCache}
              <span class="cache-indicator" class:stale={categoriesCacheStale} title={categoriesCacheStale ? 'Cache older than 7 days' : 'Using cached data'}>
                <span class="cache-dot"></span>
                cached
              </span>
            {/if}
          </div>
          <button 
            class="btn-primary btn-sm" 
            onclick={() => canMutateCategories ? (showCategoryForm = !showCategoryForm) : checkCategoryMutationAllowed()}
            disabled={!canMutateCategories}
            title={categoryMutationTooltip}
          >
            {showCategoryForm ? '✕' : '+ New'}
          </button>
        </div>

        {#if categoryError}
          <div class="alert alert-error" style="margin: 0 0 0.75rem; padding: 0.5rem 0.75rem; font-size: 0.75rem;">
            {categoryError}
          </div>
        {/if}

        {#if showCategoryForm && canMutateCategories}
          <div class="category-form">
            <label class="form-label font-sans">
              <span>Name</span>
              <input type="text" bind:value={newCategoryName} placeholder="e.g. Gaming" class="admin-input" maxlength="32" />
            </label>
            <label class="form-label font-sans">
              <span>Color</span>
              <div class="color-picker-row">
                <input type="color" bind:value={newCategoryColor} class="color-picker" />
                <input type="text" bind:value={newCategoryColor} placeholder="#RRGGBB" class="admin-input color-hex" />
              </div>
            </label>
            <button class="btn-primary" onclick={createCategory} disabled={categoryLoading || !newCategoryName.trim() || !canMutateCategories}>
              Add Category
            </button>
          </div>
        {/if}

        <ul class="category-list">
          {#each categories as cat}
            <li class="category-item" class:editing={editingCategory?.id === cat.id}>
              {#if editingCategory?.id === cat.id && canMutateCategories}
                <!-- Edit Mode -->
                <div class="category-edit-form">
                  <div class="edit-row">
                    <input type="color" bind:value={editingCategory.color} class="color-picker" />
                    <input type="text" bind:value={editingCategory.name} class="admin-input" maxlength="32" />
                  </div>
                  <div class="edit-row">
                    <input type="text" bind:value={editingCategory.color} class="admin-input color-hex" placeholder="#RRGGBB" />
                  </div>
                  <div class="edit-actions">
                    <button class="btn-sm btn-primary" onclick={updateCategorySubmit} disabled={categoryLoading || !canMutateCategories}>Save</button>
                    <button class="btn-sm btn-secondary" onclick={cancelEditCategory}>Cancel</button>
                  </div>
                </div>
              {:else}
                <!-- Display Mode -->
                <div class="category-display">
                  <span class="category-swatch" style="background: {cat.color}"></span>
                  <div class="category-info">
                    <span class="category-name font-sans">{cat.name}</span>
                    <span class="category-key">{cat.key}</span>
                  </div>
                  <div class="category-actions">
                    <button 
                      class="btn-icon" 
                      onclick={() => startEditCategory(cat)} 
                      title={canMutateCategories ? 'Edit' : categoryMutationTooltip}
                      disabled={!canMutateCategories}
                    >✎</button>
                    {#if !cat.isSystem}
                      <button 
                        class="btn-icon btn-icon-danger" 
                        onclick={() => deleteCategory(cat)} 
                        title={canMutateCategories ? 'Delete' : categoryMutationTooltip}
                        disabled={!canMutateCategories}
                      >×</button>
                    {:else}
                      <span class="system-badge">system</span>
                    {/if}
                  </div>
                </div>
              {/if}
            </li>
          {/each}
          {#if categories.length === 0 && !categoryLoading}
            <li class="empty-state font-sans">No categories yet</li>
          {/if}
          {#if categoryLoading && categories.length === 0}
            <li class="empty-state font-sans">Loading...</li>
          {/if}
        </ul>
      </aside>
      </div>
    {/snippet}
  </AdminAuth>
</div>

<style>
  /* ========== BASE / LAYOUT ========== */
  .schedule-admin {
    color: var(--color-ink);
    min-height: 100vh;
    background: var(--color-paper-warm);
    padding: 1.5rem;
    position: relative;
    max-width: 1600px;
    margin: 0 auto;
    overflow-x: hidden;
  }

  /* ========== HEADER ========== */
  .admin-header {
    margin-bottom: 1.5rem;
    padding-bottom: 1rem;
    border-bottom: 1px dashed var(--color-border);
  }
  .admin-header h1 {
    margin: 0;
    font-size: 1.625rem;
    font-weight: 600;
    color: var(--color-ink);
  }
  .header-subtitle {
    margin: 0.25rem 0 0;
    font-size: 0.75rem;
    color: var(--color-ink-muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .header-ornament {
    margin-top: 0.875rem;
    height: 6px;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 6'%3E%3Cpath d='M0 3 Q50 1 100 3 T200 3' stroke='%23E5E7EB' stroke-width='1' fill='none'/%3E%3C/svg%3E") no-repeat;
    background-size: 100% 100%;
    opacity: 0.8;
  }

  /* ========== ALERTS ========== */
  .alert {
    padding: 0.875rem 1rem;
    border-radius: var(--radius-soft);
    margin-bottom: 1rem;
    font-size: 0.875rem;
  }
  .alert-error {
    background: #fef2f2;
    border: 1px solid #fecaca;
    color: #b91c1c;
  }
  .alert-success {
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    color: #166534;
  }

  /* ========== FORM ELEMENTS ========== */
  .admin-input {
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-soft);
    background: var(--color-paper);
    color: var(--color-text);
    font-size: 0.875rem;
    transition: border-color var(--transition-smooth), box-shadow var(--transition-smooth);
  }
  .admin-input:focus {
    outline: none;
    border-color: var(--color-ink-blue);
    box-shadow: 0 0 0 3px rgba(44, 62, 80, 0.05);
  }
  .admin-input:disabled {
    background: var(--color-paper-dark);
    color: var(--color-text-muted);
    opacity: 0.6;
    cursor: not-allowed;
  }
  .admin-input.input-error {
    border-color: #dc2626;
    background: #fef2f2;
  }
  .admin-input.input-error:focus {
    border-color: #dc2626;
    box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.1);
  }
  .field-error {
    color: #dc2626;
    font-size: 0.75rem;
    margin-top: -0.25rem;
  }
  .admin-select {
    padding: 0.375rem 0.5rem;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-soft);
    background: var(--color-paper);
    color: var(--color-text);
    font-size: 0.8rem;
    cursor: pointer;
  }
  .admin-select:disabled {
    background: var(--color-paper-dark);
    cursor: not-allowed;
  }
  .form-label {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    color: var(--color-text-muted);
  }
  .form-checkbox {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.875rem;
    color: var(--color-text);
    text-transform: none;
  }

  /* ========== BUTTONS ========== */
  button {
    padding: 0.4rem 0.875rem;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-soft);
    background: var(--color-paper);
    color: var(--color-ink);
    font-size: 0.8rem;
    cursor: pointer;
    transition: all var(--transition-smooth);
  }
  button:hover:not(:disabled) {
    background: var(--color-paper-dark);
    transform: translateY(-1px);
  }
  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
  .btn-primary {
    background: var(--color-ink);
    color: var(--color-paper);
    border-color: var(--color-ink);
  }
  .btn-primary:hover:not(:disabled) {
    background: var(--color-ink-soft);
    border-color: var(--color-ink-soft);
  }
  .btn-secondary {
    background: var(--color-paper);
    border-color: var(--color-border);
  }
  .btn-danger {
    background: var(--color-paper);
    color: #b91c1c;
    border-color: var(--color-error);
  }
  .btn-danger:hover:not(:disabled) {
    background: #fef2f2;
    border-color: #f87171;
  }
  .btn-sm {
    padding: 0.3rem 0.625rem;
    font-size: 0.7rem;
  }
  .btn-icon {
    padding: 0.2rem 0.4rem;
    font-size: 0.8rem;
    line-height: 1;
    color: var(--color-ink-muted);
    border: none;
    background: transparent;
    cursor: pointer;
  }
  .btn-icon:hover:not(:disabled) {
    color: var(--color-accent-coral);
    background: var(--color-paper-edge);
  }
  .btn-icon:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .btn-publish {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    background: var(--color-accent-coral);
    border-color: var(--color-accent-coral);
  }
  .btn-publish:hover:not(:disabled) {
    background: #d66a55;
    border-color: #d66a55;
  }
  .publish-icon {
    font-size: 0.7rem;
  }
  .btn-add-slot {
    margin-top: 0.75rem;
    padding: 0.5rem;
    font-size: 0.75rem;
    font-weight: 500;
    color: var(--color-ink-muted);
    border: 1px dashed var(--color-border);
    background: transparent;
    width: 100%;
    transition: all 0.2s ease;
  }
  .btn-add-slot:hover:not(:disabled) {
    background: var(--color-paper-edge);
    border-color: var(--color-accent-coral);
    color: var(--color-accent-coral);
    transform: none;
  }

  /* ========== CONTENT GRID ========== */
  .content-grid {
    display: grid;
    grid-template-columns: 220px 1fr 240px;
    gap: 1.5rem;
    align-items: start;
  }
  @media (max-width: 1400px) {
    .content-grid {
      grid-template-columns: 200px 1fr 220px;
      gap: 1rem;
    }
  }
  @media (max-width: 1100px) {
    .content-grid {
      grid-template-columns: 1fr;
    }
    .weeks-panel {
      order: 2;
    }
    .editor-panel {
      order: 1;
    }
    .categories-panel {
      order: 3;
    }
  }

  /* ========== WEEKS PANEL (INDEX CARDS) ========== */
  .weeks-panel {
    padding: 1rem;
    align-self: start;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-card);
    box-shadow: var(--shadow-page);
  }
  .weeks-panel h2 {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    color: var(--color-ink);
  }
  .panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.875rem;
    padding-bottom: 0.625rem;
    border-bottom: 1px solid var(--color-border);
  }
  .panel-title-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  
  /* ========== CACHE INDICATOR ========== */
  .cache-indicator {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    font-size: 0.6rem;
    color: #6b7280;
    background: rgba(107, 114, 128, 0.1);
    padding: 0.15rem 0.4rem;
    border-radius: 9999px;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    font-weight: 500;
  }
  .cache-indicator.stale {
    color: #d97706;
    background: rgba(217, 119, 6, 0.1);
  }
  .cache-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
  }
  
  /* ========== AUTO-PUBLISH TOGGLE ========== */
  .auto-publish-toggle {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.625rem;
    margin-bottom: 0.625rem;
    font-size: 0.75rem;
    color: var(--color-ink-muted);
    background: var(--color-paper-edge);
    border-radius: var(--radius-soft);
    cursor: pointer;
    transition: color var(--transition-smooth);
  }
  .auto-publish-toggle:hover {
    color: var(--color-ink);
  }
  .auto-publish-toggle input[type="checkbox"] {
    accent-color: var(--color-accent-coral);
    cursor: pointer;
  }
  .toggle-label {
    user-select: none;
  }

  .new-form {
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
    padding: 0.875rem;
    margin-bottom: 0.875rem;
    background: var(--color-paper-edge);
    border-radius: var(--radius-soft);
    border: 1px dashed var(--color-border);
  }
  .weeks-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  .week-spine {
    border-radius: var(--radius-soft);
    transition: all var(--transition-smooth);
  }
  .week-spine button {
    width: 100%;
    text-align: left;
    padding: 0.625rem 0.75rem;
    border: none;
    background: transparent;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-left: 3px solid transparent;
    font-size: 0.8rem;
  }
  .week-spine:hover {
    background: var(--color-paper-edge);
  }
  .week-spine.active {
    background: var(--color-paper-edge);
  }
  .week-spine.active button {
    border-left-color: var(--color-accent-coral);
  }
  .week-spine.published button {
    border-left-color: var(--color-accent-lavender);
  }
  .spine-date {
    font-weight: 500;
    font-size: 1.1rem;
    color: var(--color-ink);
  }
  .spine-badge {
    font-size: 0.6rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--color-ink-muted);
  }
  .spine-badge.pub {
    color: var(--color-accent-lavender);
    font-weight: 600;
  }
  .spine-badge.local {
    color: var(--color-accent-coral);
    font-weight: 600;
  }
  .spine-badge.syncing {
    animation: badge-pulse 1.5s ease-in-out infinite;
  }
  @keyframes badge-pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.55; }
  }
  .week-spine.local button {
    border-left-color: var(--color-accent-coral);
    border-left-style: dashed;
  }
  .spine-badge .badge-text::after {
    content: attr(data-short);
    display: none;
  }
  @media (max-width: 420px) {
    .spine-badge .badge-text { display: none; }
    .spine-badge .badge-text::after { display: inline; }
  }
  .empty-state {
    padding: 1.5rem 1rem;
    text-align: center;
    color: var(--color-ink-muted);
    font-style: italic;
    font-size: 0.8rem;
  }

  /* ========== EDITOR PANEL ========== */
  .editor-panel {
    padding: 1.25rem;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-card);
    box-shadow: var(--shadow-panel);
  }
  .editor-panel h2 {
    margin: 0;
    font-size: 1.125rem;
    color: var(--color-ink);
  }
  .editor-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 1rem;
    margin-bottom: 1rem;
    padding-bottom: 0.875rem;
    border-bottom: 1px dashed var(--color-border);
  }
  .editor-title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.625rem;
  }
  .status-badge {
    font-size: 0.65rem;
    padding: 0.2rem 0.5rem;
    border-radius: 2px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    background: var(--color-paper-edge);
    color: var(--color-ink-muted);
  }
  .status-badge.published {
    background: rgba(155, 139, 184, 0.15);
    color: var(--color-accent-lavender);
  }
  .status-badge.live-edit {
    background: #fef2f2;
    color: #b91c1c;
    animation: pulse-badge 2s infinite;
  }
  @keyframes pulse-badge {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
  }
  
  /* ========== SYNC STATUS PILL ========== */
  .sync-status-pill {
    font-size: 0.65rem;
    padding: 0.2rem 0.5rem;
    border-radius: 9999px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
  }
  .sync-status-pill.offline {
    background: rgba(107, 114, 128, 0.15);
    color: #6b7280;
  }
  .sync-status-pill.pending {
    background: rgba(59, 130, 246, 0.12);
    color: #2563eb;
  }
  .sync-status-pill.syncing {
    background: rgba(16, 185, 129, 0.12);
    color: #059669;
    animation: pulse-sync 1.5s infinite;
  }
  .sync-status-pill.auth-required {
    background: rgba(245, 158, 11, 0.15);
    color: #d97706;
  }
  .sync-status-pill.fix-needed {
    background: rgba(239, 68, 68, 0.12);
    color: #dc2626;
  }
  @keyframes pulse-sync {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.6; }
  }
  
  .editor-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  /* ========== BANNERS ========== */
  .published-banner {
    margin-bottom: 1.25rem;
    padding: 1rem;
    background: rgba(201, 168, 87, 0.08);
    border: 1px solid rgba(201, 168, 87, 0.2);
  }
  .banner-content {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .banner-icon {
    font-size: 1.5rem;
  }
  .banner-text {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }
  .banner-text strong {
    font-size: 0.9rem;
  }
  .banner-text span {
    font-size: 0.8rem;
    color: var(--color-text-muted);
  }
  .live-edit-banner {
    margin-bottom: 1.25rem;
    padding: 0.75rem 1rem;
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-radius: var(--radius-soft);
    display: flex;
    align-items: center;
    gap: 0.625rem;
    font-size: 0.875rem;
  }
  .live-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #ef4444;
    animation: pulse-dot 1.5s infinite;
  }
  @keyframes pulse-dot {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.5; transform: scale(0.9); }
  }
  .local-draft-banner {
    margin-bottom: 1.25rem;
    padding: 0.75rem 1rem;
    background: #fefce8;
    border: 1px solid #fde047;
    border-radius: var(--radius-soft);
    display: flex;
    align-items: center;
    gap: 0.625rem;
    font-size: 0.875rem;
  }
  .draft-icon {
    font-size: 1rem;
  }
  .btn-discard {
    margin-left: auto;
    padding: 0.25rem 0.625rem;
    font-size: 0.75rem;
    background: transparent;
    border: 1px solid #ca8a04;
    color: #a16207;
    border-radius: var(--radius-soft);
  }
  .btn-discard:hover {
    background: #fef9c3;
  }

  /* ========== SECTIONS ========== */
  .section-title {
    font-size: 0.9rem;
    font-weight: 600;
    margin: 0 0 0.75rem;
    color: var(--color-text);
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }
  .meta-section {
    margin-bottom: 1.5rem;
    padding-bottom: 1.25rem;
    border-bottom: 1px solid var(--color-border);
  }
  .meta-fields {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 1rem;
  }

  /* ========== DAYS GRID ========== */
  .days-section {
    margin-bottom: 2rem;
  }
  .days-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 1.25rem;
    padding: 0.25rem;
  }

  @media (max-width: 600px) {
    .days-grid {
      grid-template-columns: 1fr;
    }

    .schedule-admin {
      padding: 0.75rem;
    }

    .editor-panel {
      padding: 0.875rem;
    }

    .day-card {
      padding: 0.75rem;
      min-height: auto;
    }

    .slot-entry {
      padding: 0.5rem;
    }

    .slot-meta {
      flex-direction: column;
      gap: 0.375rem;
    }

    .field-time,
    .field-category {
      width: 100%;
    }

    .time-input {
      width: 100%;
    }

    .type-select {
      width: 100%;
    }

    .editor-header {
      flex-direction: column;
      gap: 0.625rem;
    }

    .editor-actions {
      width: 100%;
    }

    .meta-fields {
      grid-template-columns: 1fr;
    }
  }
  .day-card {
    padding: 1rem;
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 180px;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-soft);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }
  .day-card:hover {
    transform: translateY(-1px);
    box-shadow: var(--shadow-page-hover);
  }
  .day-card .day-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.75rem;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid var(--color-border);
  }
  .day-name {
    font-size: 0.95rem;
    font-weight: 600;
    color: var(--color-ink);
    text-transform: capitalize;
  }
  .day-date-label {
    padding: 0.2rem 0.4rem;
    font-size: 0.65rem;
    font-weight: 500;
    color: var(--color-ink-muted);
    background: var(--color-paper-edge);
    border-radius: 2px;
    font-family: var(--font-mono, monospace);
    letter-spacing: 0.02em;
  }

  /* ========== SLOTS ========== */
  .slots-list {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    flex: 1;
  }
  .slot-entry {
    display: flex;
    gap: 0.75rem;
    align-items: stretch;
    padding: 0.75rem;
    background: var(--color-paper-dark);
    border-radius: var(--radius-soft);
    border: 1px solid transparent;
    transition: border-color 0.2s ease;
  }
  .slot-entry:focus-within {
    border-color: var(--color-border);
  }
  .slot-accent {
    width: 4px;
    border-radius: 4px;
    background: var(--slot-accent, var(--color-warm-gray));
    flex-shrink: 0;
  }
  .slot-fields {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
  }
  /* Fieldset-style tab labels */
  .field-wrap {
    position: relative;
  }
  .field-tab {
    position: absolute;
    top: -0.45rem;
    left: 0.5rem;
    padding: 0 0.25rem;
    font-size: 0.55rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--color-ink-muted);
    background: var(--color-paper-dark);
    pointer-events: none;
    user-select: none;
    white-space: nowrap;
    opacity: 0.5;
    transition: opacity 0.2s ease, color 0.2s ease;
    z-index: 1;
  }
  .slot-entry:hover .field-tab,
  .slot-entry:focus-within .field-tab {
    opacity: 1;
    color: var(--color-ink);
  }
  @media (pointer: coarse) {
    .field-tab {
      opacity: 0.85;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .field-tab {
      transition: none;
    }
  }
  /* Responsive category abbreviation */
  .tab-short {
    display: none;
  }
  @media (max-width: 480px) {
    .tab-full {
      display: none;
    }
    .tab-short {
      display: inline;
    }
  }
  .slot-title-input {
    font-size: 0.9rem;
    padding: 0.5rem;
    font-weight: 500;
    width: 100%;
    box-sizing: border-box;
  }
  .slot-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: flex-start;
    min-width: 0;
  }
  .field-time,
  .field-category {
    margin-top: 0.15rem;
  }
  .time-input {
    width: 75px;
    max-width: 100%;
    font-size: 0.75rem;
    padding: 0.375rem 0.5rem;
    text-align: center;
    box-sizing: border-box;
  }
  .type-select {
    flex: 1;
    min-width: 80px;
    max-width: 100%;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    box-sizing: border-box;
  }
  
  /* Unknown category styling */
  .select-unknown {
    border-color: #d97706 !important;
    background: rgba(217, 119, 6, 0.05) !important;
  }
  .option-unknown {
    color: #d97706;
    font-weight: 600;
  }
  .field-unknown {
    position: relative;
  }
  .unknown-badge {
    position: absolute;
    right: 0.25rem;
    top: 50%;
    transform: translateY(-50%);
    font-size: 0.7rem;
    color: #d97706;
    pointer-events: none;
  }

  /* ========== LEGEND ========== */
  .legend-section {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 1.25rem;
    padding-top: 1rem;
    border-top: 1px solid var(--color-border);
    margin-top: 0.5rem;
  }
  .legend-item {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    font-size: 0.75rem;
    color: var(--color-text-muted);
    text-transform: capitalize;
  }
  .legend-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  /* ========== EMPTY STATE ========== */
  .empty-editor {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 4rem 2rem;
    text-align: center;
    color: var(--color-text-muted);
  }
  .empty-icon {
    font-size: 3rem;
    margin-bottom: 1rem;
    opacity: 0.4;
  }
  .empty-editor p {
    margin: 0;
  }
  .empty-hint {
    font-size: 0.875rem;
    margin-top: 0.25rem;
  }

  /* ========== MODAL ========== */
  .modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 1rem;
  }
  .modal-card {
    max-width: 420px;
    width: 100%;
    padding: 1.5rem;
  }
  .modal-header {
    margin-bottom: 1rem;
  }
  .modal-stamp {
    display: inline-block;
    font-size: 0.625rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    padding: 0.25rem 0.5rem;
    background: #fef2f2;
    color: #b91c1c;
    border-radius: 2px;
    margin-bottom: 0.5rem;
  }
  .modal-header h3 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 600;
  }
  .modal-body {
    font-size: 0.9rem;
    line-height: 1.5;
    color: var(--color-text);
  }
  .modal-body p {
    margin: 0 0 0.5rem;
  }
  .modal-hint {
    font-size: 0.8rem;
    color: var(--color-text-muted);
    font-style: italic;
  }
  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    margin-top: 1.25rem;
    padding-top: 1rem;
    border-top: 1px solid var(--color-border);
  }

  /* ========== CATEGORIES PANEL (RIGHT SIDEBAR) ========== */
  .categories-panel {
    padding: 1rem;
    align-self: start;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-card);
    box-shadow: var(--shadow-page);
  }
  .categories-panel h2 {
    margin: 0;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--color-ink);
  }
  .category-form {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.875rem;
    margin-bottom: 1rem;
    background: var(--color-paper-dark);
    border-radius: var(--radius-soft);
    border: 1px dashed var(--color-border);
  }
  .color-picker-row {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }
  .color-picker {
    width: 36px;
    height: 32px;
    padding: 2px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-soft);
    background: var(--color-paper);
    cursor: pointer;
  }
  .color-picker::-webkit-color-swatch-wrapper {
    padding: 2px;
  }
  .color-picker::-webkit-color-swatch {
    border-radius: 2px;
    border: none;
  }
  .color-hex {
    flex: 1;
    font-family: monospace;
    font-size: 0.8rem;
    text-transform: uppercase;
  }
  .category-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }
  .category-item {
    border-radius: var(--radius-soft);
    transition: background var(--transition-smooth);
  }
  .category-item:hover {
    background: var(--color-paper-dark);
  }
  .category-item.editing {
    background: var(--color-paper-dark);
    padding: 0.5rem;
  }
  .category-display {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    padding: 0.5rem 0.625rem;
  }
  .category-swatch {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    flex-shrink: 0;
    box-shadow: inset 0 0 0 1px rgba(0,0,0,0.1);
  }
  .category-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }
  .category-name {
    font-size: 0.8rem;
    font-weight: 500;
    color: var(--color-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .category-key {
    font-size: 0.65rem;
    color: var(--color-text-muted);
    font-family: monospace;
  }
  .category-actions {
    display: flex;
    gap: 0.125rem;
    opacity: 0;
    transition: opacity var(--transition-smooth);
  }
  .category-item:hover .category-actions {
    opacity: 1;
  }
  .btn-icon-danger:hover:not(:disabled) {
    color: #b91c1c;
    background: #fef2f2;
  }
  .system-badge {
    font-size: 0.55rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 0.125rem 0.375rem;
    background: var(--color-paper-dark);
    color: var(--color-text-muted);
    border-radius: 2px;
  }
  .category-edit-form {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .edit-row {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }
  .edit-row .admin-input {
    flex: 1;
    padding: 0.375rem 0.5rem;
    font-size: 0.8rem;
  }
  .edit-actions {
    display: flex;
    gap: 0.375rem;
    justify-content: flex-end;
    margin-top: 0.25rem;
  }
</style>
