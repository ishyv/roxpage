<script lang="ts">
  // Auth handled by AdminAuth component
  import AdminAuth from '$lib/comp/admin/AdminAuth.svelte';
  import { loadDraft, saveDraft, clearDraft, debounce, extractEditableDTO, type ScheduleDraft } from '$lib/draft-storage';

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
  
  // Draft autosave state
  let hasLocalDraft = $state(false);
  let draftLoaded = $state(false);

  // Categories state
  let categories = $state<ScheduleCategory[]>([]);
  let categoryLoading = $state(false);
  let categoryError = $state('');
  let showCategoryForm = $state(false);
  let editingCategory = $state<ScheduleCategory | null>(null);
  let newCategoryName = $state('');
  let newCategoryColor = $state('#2B5CFF');
  
  // Derived: category color map for quick lookup
  const categoryColors = $derived(() => {
    const map: Record<string, string> = {};
    for (const cat of categories) {
      map[cat.key] = cat.color;
    }
    // Fallback for unknown types
    if (!map['off']) map['off'] = '#95A5A6';
    return map;
  });

  // With cookie-based auth, we just need Content-Type header.
  // The httpOnly session cookie is sent automatically by the browser.
  function authHeaders() {
    return { 'Content-Type': 'application/json' };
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
    } catch (e: any) { error = e.message; }
    finally { loading = false; }
  }

  async function loadWeek(id: string) {
    if (!authenticated) return;
    loading = true;
    error = '';
    draftLoaded = false;
    hasLocalDraft = false;
    
    try {
      const res = await fetch(`/api/schedule/week/${id}`, { headers: authHeaders() });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to load');
      const serverWeek = await res.json();
      
      // Check for local draft
      const mode = serverWeek.status === 'published' ? 'live' : 'draft';
      const localDraft = loadDraft(id, mode);
      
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
   * Trigger draft autosave on any edit.
   */
  function onFieldChange() {
    debouncedSaveDraft();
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
    
    loading = true;
    error = '';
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
    } catch (e: any) { error = e.message; }
    finally { loading = false; }
  }

  async function saveWeek() {
    if (!authenticated || !selectedWeek) return;
    // For published weeks, require live edit mode
    if (selectedWeek.status === 'published' && !liveEditMode) return;
    
    loading = true;
    error = '';
    try {
      // Add allowPublished param for published weeks in live edit mode
      const url = selectedWeek.status === 'published' && liveEditMode
        ? `/api/schedule/week/${selectedWeek.id}?allowPublished=1`
        : `/api/schedule/week/${selectedWeek.id}`;
      
      // Sanitize payload: send only editable fields, strip dateLabel and other computed/metadata fields
      const payload = {
        weekStartISO: selectedWeek.weekStartISO,
        timezone: selectedWeek.timezone,
        accuracyRate: selectedWeek.accuracyRate,
        approxSpawnText: selectedWeek.approxSpawnText,
        days: selectedWeek.days.map(day => ({
          dow: day.dow,
          dayLabel: day.dayLabel,
          // dateLabel is computed, do NOT send it
          slots: day.slots.map(slot => ({
            title: slot.title,
            time: slot.time || undefined, // ensure empty string becomes undefined
            type: slot.type
          }))
        }))
      };
      
      const res = await fetch(url, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) {
        const data = await res.json();
        // Show detailed validation errors if available
        if (data.details && Array.isArray(data.details)) {
          const firstError = data.details[0];
          throw new Error(`${data.error}: ${firstError.field} - ${firstError.message}`);
        }
        throw new Error(data.error || 'Save failed');
      }
      selectedWeek = await res.json();
      await loadWeeks();
      clearCurrentDraft(); // Clear local draft on successful save
      successMsg = liveEditMode ? 'Live changes saved!' : 'Saved!';
      setTimeout(() => successMsg = '', 3000);
    } catch (e: any) { error = e.message; }
    finally { loading = false; }
  }
  
  async function cloneToDraft() {
    if (!authenticated || !selectedWeek) return;
    loading = true;
    error = '';
    try {
      const res = await fetch(`/api/schedule/week/${selectedWeek.id}?action=clone`, {
        method: 'POST', headers: authHeaders()
      });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to clone');
      const cloned = await res.json();
      await loadWeeks();
      await loadWeek(cloned.id);
      liveEditMode = false;
      successMsg = 'Cloned to draft!';
      setTimeout(() => successMsg = '', 3000);
    } catch (e: any) { error = e.message; }
    finally { loading = false; }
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
    if (!confirm('Publish this schedule? It will become live.')) return;
    loading = true;
    error = '';
    try {
      const res = await fetch(`/api/schedule/week/${selectedWeek.id}/publish`, {
        method: 'POST', headers: authHeaders()
      });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed');
      clearCurrentDraft(); // Clear local draft on successful publish
      await loadWeeks();
      await loadWeek(selectedWeek.id);
      successMsg = 'Published!';
      setTimeout(() => successMsg = '', 3000);
    } catch (e: any) { error = e.message; }
    finally { loading = false; }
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
  async function loadCategories() {
    if (!authenticated) return;
    categoryLoading = true;
    categoryError = '';
    try {
      const res = await fetch('/api/schedule/categories', { headers: authHeaders() });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to load categories');
      categories = await res.json();
    } catch (e: any) { categoryError = e.message; }
    finally { categoryLoading = false; }
  }

  async function createCategory() {
    if (!authenticated || !newCategoryName.trim()) return;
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
    editingCategory = { ...cat };
  }

  function cancelEditCategory() {
    editingCategory = null;
  }

  function getCategoryColor(key: string): string {
    return categoryColors()[key] || categoryColors()['off'] || '#95A5A6';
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
    if (res.status !== 401 && res.status !== 403) return false;
    adminAuth?.handleAuthFailure();
    return true;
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
  <div class="modal-overlay" role="dialog" aria-modal="true" onclick={cancelLiveEdit} onkeydown={(e) => e.key === 'Escape' && cancelLiveEdit()}>
    <div class="modal-card paper-surface depth-2" role="document" onclick={(e) => e.stopPropagation()} onkeydown={(e) => e.stopPropagation()}>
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

<div class="schedule-admin paper-grain">
  <!-- Header -->
  <header class="admin-header">
    <div class="header-content">
      <h1 class="font-serif">Schedule Ledger</h1>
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
          <h2 class="font-serif">Volumes</h2>
          <button class="btn-primary btn-sm" onclick={() => showNewForm = !showNewForm}>
            {showNewForm ? '✕' : '+ New'}
          </button>
        </div>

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
            <li class="week-spine" class:active={selectedWeek?.id === week.id} class:published={week.status === 'published'}>
              <button onclick={() => loadWeek(week.id)}>
                <span class="spine-date font-serif">{week.weekStartISO}</span>
                <span class="spine-badge" class:pub={week.status === 'published'}>
                  {week.status === 'published' ? '◆ LIVE' : '◇ draft'}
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
                      <div class="slot-entry" style="--slot-accent: {getCategoryColor(slot.type)}">
                        <div class="slot-accent"></div>
                        <div class="slot-fields">
                          <input 
                            type="text" 
                            bind:value={slot.title} 
                            placeholder="Activity title" 
                            disabled={!canEdit()} 
                            oninput={onFieldChange}
                            class="admin-input slot-title-input" 
                          />
                          <div class="slot-meta">
                            <input 
                              type="text" 
                              bind:value={slot.time} 
                              placeholder="Time" 
                              disabled={!canEdit()} 
                              oninput={onFieldChange}
                              class="admin-input time-input" 
                            />
                            <select bind:value={slot.type} disabled={!canEdit()} onchange={onFieldChange} class="admin-select type-select">
                              {#each categories as cat}
                                <option value={cat.key}>{cat.name}</option>
                              {/each}
                            </select>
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
            {#each categories as cat}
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
          <h2 class="font-serif">Categories</h2>
          <button class="btn-primary btn-sm" onclick={() => showCategoryForm = !showCategoryForm}>
            {showCategoryForm ? '✕' : '+ New'}
          </button>
        </div>

        {#if categoryError}
          <div class="alert alert-error" style="margin: 0 0 0.75rem; padding: 0.5rem 0.75rem; font-size: 0.75rem;">
            {categoryError}
          </div>
        {/if}

        {#if showCategoryForm}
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
            <button class="btn-primary" onclick={createCategory} disabled={categoryLoading || !newCategoryName.trim()}>
              Add Category
            </button>
          </div>
        {/if}

        <ul class="category-list">
          {#each categories as cat}
            <li class="category-item" class:editing={editingCategory?.id === cat.id}>
              {#if editingCategory?.id === cat.id}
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
                    <button class="btn-sm btn-primary" onclick={updateCategorySubmit} disabled={categoryLoading}>Save</button>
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
                    <button class="btn-icon" onclick={() => startEditCategory(cat)} title="Edit">✎</button>
                    {#if !cat.isSystem}
                      <button class="btn-icon btn-icon-danger" onclick={() => deleteCategory(cat)} title="Delete">×</button>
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
  }
  .btn-icon:hover:not(:disabled) {
    color: var(--color-accent-coral);
    background: var(--color-paper-edge);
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
    font-size: 0.8rem;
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
    gap: 0.5rem;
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
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .slot-title-input {
    font-size: 0.9rem;
    padding: 0.5rem;
    font-weight: 500;
  }
  .slot-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
  }
  .time-input {
    width: 75px;
    font-size: 0.75rem;
    padding: 0.375rem 0.5rem;
    text-align: center;
  }
  .type-select {
    flex: 1;
    min-width: 100px;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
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
