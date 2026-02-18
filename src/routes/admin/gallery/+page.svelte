<script lang="ts">
  import { onMount } from 'svelte';
  import AdminAuth from '$lib/comp/admin/AdminAuth.svelte';
  import { 
    fetchAdminGalleryItems, 
    createGalleryItem, 
    updateGalleryItem, 
    deleteGalleryItem,
    validateImageUrl,
    SIZE_OPTIONS,
    sizeFromFilename,
    captionFromFilename,
    getImageHostInfo,
    GalleryApiError
  } from '$lib/gallery/registry';
  import type { PublicGalleryItem, CreateGalleryItemDTO, UpdateGalleryItemDTO, ValidationError } from '$lib/server/gallery-types';
  import { fade, slide } from 'svelte/transition';

  type UnregisteredGalleryItem = PublicGalleryItem & {
    _unregistered?: boolean;
    _localFilename?: string;
  };

  // Auth ref
  let adminAuth: AdminAuth;

  // State
  let items = $state<PublicGalleryItem[]>([]);
  let unregisteredItems = $state<UnregisteredGalleryItem[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let showAddModal = $state(false);
  let editingItem = $state<PublicGalleryItem | null>(null);
  let filterKind = $state<'all' | 'local' | 'remote'>('all');
  let filterPublished = $state<'all' | 'published' | 'unpublished'>('all');
  let brokenItems = $state<Record<string, boolean>>({});
  let conflictItem = $state<PublicGalleryItem | null>(null);
  const brokenCount = $derived(Object.keys(brokenItems).length);
  const visibleUnregisteredItems = $derived(
    filterKind === 'remote' || filterPublished === 'unpublished' ? [] : unregisteredItems
  );

  // Form state for add/edit
  let formMode = $state<'local' | 'remote'>('remote');
  let formUrl = $state('');
  let formFilename = $state('');
  let formCaption = $state('');
  let formAlt = $state('');
  let formTags = $state('');
  let formSize = $state<PublicGalleryItem['size']>('small');
  let formPublished = $state(true);
  let formValidating = $state(false);
  let formError = $state<string | null>(null);
  let fieldErrors = $state<Record<string, string>>({});
  let urlValidationResult = $state<{ valid: boolean; error?: string } | null>(null);
  let isSaving = $state(false);

  // Load gallery items
  async function loadItems() {
    loading = true;
    error = null;
    try {
      const filter: { kind?: 'local' | 'remote'; published?: boolean; includeUnregistered?: boolean } = {
        includeUnregistered: true
      };
      if (filterKind !== 'all') filter.kind = filterKind;
      if (filterPublished === 'published') filter.published = true;
      if (filterPublished === 'unpublished') filter.published = false;
      
      const result = await fetchAdminGalleryItems(filter);
      items = result.items;
      unregisteredItems = (result.unregistered || []).filter((item) => (item as UnregisteredGalleryItem)._unregistered);
      brokenItems = {};
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load gallery';
      error = message;
      console.error('Failed to load gallery:', err);
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    loadItems();
  });

  // Validate URL when user stops typing
  let urlDebounceTimer: ReturnType<typeof setTimeout>;
  async function handleUrlChange(url: string) {
    clearTimeout(urlDebounceTimer);
    urlValidationResult = null;
    delete fieldErrors.url;
    
    if (!url.trim()) return;
    
    urlDebounceTimer = setTimeout(async () => {
      formValidating = true;
      try {
        const result = await validateImageUrl(url);
        urlValidationResult = { valid: result.valid, error: result.error };
        if (!result.valid && result.error) {
          fieldErrors.url = result.error;
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Validation failed';
        urlValidationResult = { valid: false, error: message };
        fieldErrors.url = message;
      } finally {
        formValidating = false;
      }
    }, 500);
  }

  // Auto-update caption/alt when filename changes
  function handleFilenameChange(filename: string) {
    if (!formCaption) {
      formCaption = captionFromFilename(filename);
    }
    if (!formAlt) {
      formAlt = formCaption || captionFromFilename(filename);
    }
    formSize = sizeFromFilename(filename);
    delete fieldErrors.filename;
  }

  // Reset form
  function resetForm() {
    formMode = 'remote';
    formUrl = '';
    formFilename = '';
    formCaption = '';
    formAlt = '';
    formTags = '';
    formSize = 'small';
    formPublished = true;
    formError = null;
    fieldErrors = {};
    urlValidationResult = null;
    conflictItem = null;
  }

  // Open add modal
  function openAddModal() {
    resetForm();
    editingItem = null;
    showAddModal = true;
  }

  function getUnregisteredFilename(item: UnregisteredGalleryItem): string {
    if (item._localFilename) return item._localFilename;
    const fallback = item.fallbackSrc?.split('/').pop() || '';
    if (!fallback) return '';
    return fallback.replace(/-\d+\.(webp|avif|jpg|png)$/i, '.$1');
  }

  function openAddModalFromSuggestion(item: UnregisteredGalleryItem) {
    resetForm();
    editingItem = null;
    showAddModal = true;
    formMode = 'local';
    formFilename = getUnregisteredFilename(item);
    formCaption = item.caption || captionFromFilename(formFilename);
    formAlt = item.alt || formCaption;
    formSize = item.size || sizeFromFilename(formFilename);
    formPublished = true;
  }

  // Open edit modal
  function openEditModal(item: PublicGalleryItem) {
    resetForm();
    editingItem = item;
    showAddModal = true;
    formMode = item.kind;
    formCaption = item.caption;
    formAlt = item.alt;
    formTags = item.tags?.join(', ') || '';
    formSize = item.size;
    formPublished = item.published ?? true; // Use actual published state
    
    if (item.kind === 'remote') {
      formUrl = item.remoteUrl || '';
    }
  }

  // Close modal
  function closeModal() {
    showAddModal = false;
    editingItem = null;
  }

  // Format field errors from API response
  function formatFieldErrors(details: unknown): Record<string, string> {
    if (!details) return {};

    if (Array.isArray(details)) {
      const errors: Record<string, string> = {};
      for (const detail of details as ValidationError[]) {
        const field = detail.path[0] || 'general';
        errors[field] = detail.message;
      }
      return errors;
    }

    if (typeof details === 'object') {
      const detailObj = details as Record<string, unknown>;
      if (detailObj.fieldErrors && typeof detailObj.fieldErrors === 'object') {
        return detailObj.fieldErrors as Record<string, string>;
      }
      if (detailObj.validationErrors && typeof detailObj.validationErrors === 'object') {
        return detailObj.validationErrors as Record<string, string>;
      }
    }

    return {};
  }

  function markBroken(id: string) {
    if (!brokenItems[id]) {
      brokenItems = { ...brokenItems, [id]: true };
    }
  }

  async function refreshAfterConflict() {
    await loadItems();
    if (conflictItem) {
      openEditModal(conflictItem);
    } else {
      closeModal();
    }
    conflictItem = null;
  }

  // Save item (create or update)
  async function saveItem() {
    formError = null;
    fieldErrors = {};
    isSaving = true;

    // Client-side validation
    let hasErrors = false;
    if (formMode === 'remote' && !formUrl.trim()) {
      fieldErrors.url = 'URL is required for remote images';
      hasErrors = true;
    }
    if (formMode === 'local' && !editingItem && !formFilename.trim()) {
      fieldErrors.filename = 'Filename is required for local images';
      hasErrors = true;
    }
    if (!formCaption.trim()) {
      fieldErrors.caption = 'Caption is required';
      hasErrors = true;
    }
    if (formCaption.trim().length > 200) {
      fieldErrors.caption = 'Caption must be less than 200 characters';
      hasErrors = true;
    }
    if (formAlt.trim().length > 500) {
      fieldErrors.alt = 'Alt text must be less than 500 characters';
      hasErrors = true;
    }

    if (hasErrors) {
      isSaving = false;
      return;
    }

    try {
      const tags = formTags.split(',').map(t => t.trim()).filter(Boolean);
      // Validate tag length
      const invalidTag = tags.find(t => t.length > 50);
      if (invalidTag) {
        fieldErrors.tags = `Tag "${invalidTag}" is too long (max 50 characters)`;
        isSaving = false;
        return;
      }

      if (editingItem) {
        // Update existing
        const update: UpdateGalleryItemDTO = {
          caption: formCaption.trim(),
          alt: formAlt.trim() || formCaption.trim(),
          tags,
          size: formSize,
          published: formPublished
        };

        if (editingItem.kind === 'remote' && formUrl.trim()) {
          update.remote = { url: formUrl.trim() };
        }

        if (editingItem.updatedAt) {
          update.ifMatchUpdatedAt = editingItem.updatedAt;
        }

        await updateGalleryItem(editingItem.id, update);
      } else {
        // Create new
        const create: CreateGalleryItemDTO = {
          kind: formMode,
          caption: formCaption.trim(),
          alt: formAlt.trim() || formCaption.trim(),
          tags,
          size: formSize,
          published: formPublished
        };

        if (formMode === 'remote') {
          create.remote = { url: formUrl.trim() };
        } else {
          create.local = { filename: formFilename.trim() };
        }

        await createGalleryItem(create);
      }

      closeModal();
      await loadItems();
    } catch (err) {
      // Handle structured API errors
      if (err instanceof GalleryApiError) {
        if (err.code === 'CONFLICT') {
          formError = err.userMessage || 'This item was updated elsewhere.';
          const details = err.details as { current?: PublicGalleryItem } | undefined;
          conflictItem = details?.current ?? null;
        } else if (err.code === 'VALIDATION_ERROR' && err.details) {
          fieldErrors = formatFieldErrors(err.details);
          formError = err.userMessage || 'Please fix the errors below';
        } else {
          formError = err.userMessage || err.message || 'An error occurred';
        }
      } else if (err && typeof err === 'object' && 'code' in err) {
        const apiError = err as { code: string; message: string; details?: unknown; userMessage?: string };
        
        if (apiError.code === 'CONFLICT') {
          formError = apiError.userMessage || 'This item was updated elsewhere.';
        } else if (apiError.code === 'VALIDATION_ERROR' && apiError.details) {
          fieldErrors = formatFieldErrors(apiError.details);
          formError = apiError.userMessage || 'Please fix the errors below';
        } else {
          formError = apiError.userMessage || apiError.message || 'An error occurred';
        }
      } else {
        const message = err instanceof Error ? err.message : 'Failed to save';
        formError = message;
      }
      console.error('Save error:', err);
    } finally {
      isSaving = false;
    }
  }

  // Toggle published status (hide/show)
  async function handleTogglePublished(item: PublicGalleryItem) {
    const action = item.published ? 'hide' : 'show';
    if (!confirm(`${action === 'hide' ? 'Hide' : 'Show'} "${item.caption}"?`)) {
      return;
    }

    try {
      const update: UpdateGalleryItemDTO = { published: !item.published };
      if (item.updatedAt) {
        update.ifMatchUpdatedAt = item.updatedAt;
      }
      await updateGalleryItem(item.id, update);
      await loadItems();
    } catch (err) {
      if (err instanceof GalleryApiError && err.code === 'CONFLICT') {
        alert(err.userMessage || 'This item was updated elsewhere. Please refresh.');
      } else {
        const message = err instanceof Error ? err.message : 'Failed to update';
        alert(message);
      }
      console.error('Toggle error:', err);
    }
  }

  // Get host badge info
  function getHostBadge(url: string) {
    return getImageHostInfo(url);
  }
</script>

<AdminAuth bind:this={adminAuth}>
  <div class="gallery-admin">
    <!-- Sketchbook-style header -->
    <header class="admin-header">
      <div class="header-left">
        <div class="title-wrapper">
          <span class="sketch-icon">🎨</span>
          <div>
            <h1 class="page-title">Gallery Manager</h1>
            <p class="page-subtitle">Curate the collection — drag, drop, and organize</p>
          </div>
        </div>
      </div>
      <button class="add-btn" onclick={openAddModal}>
        <span class="btn-icon">+</span>
        <span>Add Artwork</span>
      </button>
    </header>

    <!-- Washi tape style filters -->
    <div class="filters">
      <div class="filter-row">
        <div class="filter-group">
          <label for="kind-filter" class="filter-label">Source</label>
          <select id="kind-filter" bind:value={filterKind} onchange={loadItems} class="filter-select">
            <option value="all">All Sources</option>
            <option value="local">📁 Local Files</option>
            <option value="remote">🌐 Remote URLs</option>
          </select>
        </div>
        
        <div class="filter-group">
          <label for="published-filter" class="filter-label">Status</label>
          <select id="published-filter" bind:value={filterPublished} onchange={loadItems} class="filter-select">
            <option value="all">All Status</option>
            <option value="published">✓ Published</option>
            <option value="unpublished">👁 Hidden</option>
          </select>
        </div>

        <div class="results-count">
          {#if !loading}
            <span class="count-number">{items.length}</span>
            <span class="count-label">{items.length === 1 ? 'artwork' : 'artworks'}</span>
          {/if}
        </div>
      </div>

      <button class="refresh-btn" onclick={loadItems} disabled={loading} aria-label="Refresh gallery">
        <svg class="refresh-icon" class:spinning={loading} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
        </svg>
      </button>
    </div>

    <!-- Error state -->
    {#if error}
      <div class="error-banner" transition:slide role="alert">
        <span class="error-icon">⚠️</span>
        <span>{error}</span>
        <button class="error-dismiss" onclick={() => error = null} aria-label="Dismiss error">×</button>
      </div>
    {/if}

    {#if brokenCount > 0}
      <div class="warning-banner" role="status">
        <span class="warning-icon">⚠️</span>
        <span>{brokenCount} {brokenCount === 1 ? 'item' : 'items'} failed to load. You can edit or hide them.</span>
      </div>
    {/if}

    {#if !loading && visibleUnregisteredItems.length > 0}
      <section class="unregistered-section" transition:slide>
        <div class="unregistered-head">
          <h2>Unregistered Local Files</h2>
          <p>{visibleUnregisteredItems.length} {visibleUnregisteredItems.length === 1 ? 'file is' : 'files are'} available to add.</p>
        </div>
        <div class="unregistered-list">
          {#each visibleUnregisteredItems as item (item.id)}
            <article class="unregistered-card">
              <div class="unregistered-preview">
                {#if item.fallbackSrc}
                  <img src={item.fallbackSrc} alt={item.alt || item.caption} loading="lazy" />
                {:else}
                  <div class="no-image">
                    <span>🎨</span>
                    <span>No preview</span>
                  </div>
                {/if}
              </div>
              <div class="unregistered-body">
                <p class="unregistered-title">{item.caption || getUnregisteredFilename(item)}</p>
                <p class="unregistered-filename">{getUnregisteredFilename(item)}</p>
              </div>
              <button class="add-db-btn" onclick={() => openAddModalFromSuggestion(item)}>
                + Add to DB
              </button>
            </article>
          {/each}
        </div>
      </section>
    {/if}

    <!-- Gallery grid -->
    <div class="gallery-grid">
      {#if loading}
        <div class="loading-state">
          <div class="sketch-loader">
            <div class="loader-circle"></div>
            <div class="loader-pencil">✏️</div>
          </div>
          <p>Sketching the gallery...</p>
        </div>
      {:else if items.length === 0}
        <div class="empty-state">
          <div class="empty-illustration">
            <span class="empty-icon">🖼️</span>
            <div class="empty-doodle"></div>
          </div>
          <h3 class="empty-title">The canvas is blank</h3>
          <p class="empty-text">Add your first artwork to get started</p>
          {#if filterKind !== 'all' || filterPublished !== 'all'}
            <button class="add-btn-secondary" onclick={() => { filterKind = 'all'; filterPublished = 'all'; loadItems(); }}>
              Clear filters
            </button>
          {:else}
            <button class="add-btn-secondary" onclick={openAddModal}>
              <span>+</span> Add Artwork
            </button>
          {/if}
        </div>
      {:else}
        {#each items as item, index (item.id)}
          {@const isBroken = !!brokenItems[item.id]}
          <div 
            class="gallery-card" 
            class:unpublished={!item.published}
            class:size-large={item.size === 'large'}
            style="--card-index: {index}"
            transition:fade={{ delay: index * 30 }}
          >
            <!-- Tape decoration -->
            <div class="tape tape-top"></div>
            
            <div class="card-image">
              {#if isBroken}
                <div class="no-image broken">
                  <span>⚠️</span>
                  <span>Broken image</span>
                </div>
              {:else if item.kind === 'local' && item.fallbackSrc}
                <img src={item.fallbackSrc} alt={item.alt} loading="lazy" onerror={() => markBroken(item.id)} />
              {:else if item.kind === 'remote' && item.remoteUrl}
                <img src={item.remoteUrl} alt={item.alt} loading="lazy" onerror={() => markBroken(item.id)} />
              {:else}
                <div class="no-image">
                  <span>🎨</span>
                  <span>No preview</span>
                </div>
              {/if}
              
              <div class="card-badges">
                <span class="badge kind-{item.kind}">{item.kind === 'local' ? '📁 Local' : '🌐 Remote'}</span>
                {#if item.kind === 'remote' && item.remoteUrl}
                  {@const hostBadge = getHostBadge(item.remoteUrl)}
                  {#if hostBadge}
                    <span class="badge host-badge" style="--host-color: {hostBadge.color}">
                      {hostBadge.name}
                    </span>
                  {/if}
                {/if}
                {#if !item.published}
                  <span class="badge hidden-badge">👁 Hidden</span>
                {/if}
                {#if isBroken}
                  <span class="badge broken-badge">⚠️ Broken</span>
                {/if}
              </div>

              <!-- Hover overlay -->
              <div class="image-overlay">
                <button class="overlay-btn edit" onclick={(e) => { e.stopPropagation(); openEditModal(item); }}>
                  ✏️ Edit
                </button>
                <button 
                  class="overlay-btn hide" 
                  class:show={!item.published}
                  onclick={(e) => { e.stopPropagation(); handleTogglePublished(item); }}
                >
                  {item.published ? '👁 Hide' : '👁 Show'}
                </button>
              </div>
            </div>
            
            <div class="card-content">
              <h3 class="card-title">{item.caption}</h3>
              <div class="card-meta">
                <span class="size-badge size-{item.size}">
                  {#if item.size === 'large'}
                    🖼️ Large
                  {:else if item.size === 'medium-h'}
                    ⬌ Medium
                  {:else if item.size === 'medium-v'}
                    ⬍ Medium
                  {:else}
                    🖼️ Small
                  {/if}
                </span>
              </div>
              {#if item.tags?.length > 0}
                <div class="card-tags">
                  {#each item.tags?.slice(0, 3) || [] as tag}
                    <span class="tag">#{tag}</span>
                  {/each}
                  {#if (item.tags?.length || 0) > 3}
                    <span class="tag-more">+{(item.tags?.length || 0) - 3}</span>
                  {/if}
                </div>
              {/if}
            </div>
          </div>
        {/each}
      {/if}
    </div>

    <!-- Add/Edit Modal -->
    {#if showAddModal}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <div class="modal-overlay" onclick={(e) => e.target === e.currentTarget && closeModal()} transition:fade role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">
        <div class="modal" transition:slide>
          <header class="modal-header">
            <div class="modal-title-wrapper">
              <span class="modal-icon">{editingItem ? '✏️' : '🎨'}</span>
              <h2 id="modal-title">{editingItem ? 'Edit Artwork' : 'Add Artwork'}</h2>
            </div>
            <button class="close-btn" onclick={closeModal} aria-label="Close">×</button>
          </header>

          <div class="modal-body">
            {#if formError}
              <div class="form-error" role="alert" transition:slide>
                <span class="error-icon">⚠️</span>
                {formError}
              </div>
            {/if}
            {#if conflictItem}
              <div class="form-conflict" role="status">
                <span class="conflict-icon">↻</span>
                <span>This item changed elsewhere.</span>
                <button class="conflict-btn" type="button" onclick={refreshAfterConflict}>
                  Refresh
                </button>
              </div>
            {/if}

            <!-- Mode toggle (only for new items) -->
            {#if !editingItem}
              <div class="form-group">
                <span class="form-label" id="image-source-label">Image Source</span>
                <div class="mode-toggle" role="group" aria-labelledby="image-source-label">
                  <button 
                    class="mode-btn" 
                    class:active={formMode === 'remote'}
                    onclick={() => formMode = 'remote'}
                    type="button"
                  >
                    <span>🌐</span>
                    Remote URL
                  </button>
                  <button 
                    class="mode-btn" 
                    class:active={formMode === 'local'}
                    onclick={() => formMode = 'local'}
                    type="button"
                  >
                    <span>📁</span>
                    Local File
                  </button>
                </div>
              </div>
            {/if}

            <!-- Remote URL input -->
            {#if formMode === 'remote'}
              <div class="form-group" class:has-error={fieldErrors.url}>
                <label for="url">Image URL</label>
                <input
                  id="url"
                  type="url"
                  placeholder="https://cdn.discordapp.com/..."
                  bind:value={formUrl}
                  oninput={(e) => handleUrlChange(e.currentTarget.value)}
                  disabled={!!editingItem}
                  aria-invalid={!!fieldErrors.url}
                  aria-describedby={fieldErrors.url ? 'url-error' : undefined}
                />
                {#if fieldErrors.url}
                  <span id="url-error" class="field-error" transition:slide>{fieldErrors.url}</span>
                {:else if formValidating}
                  <span class="validation-hint">
                    <span class="spinner-small"></span>
                    Validating...
                  </span>
                {:else if urlValidationResult}
                  <span class="validation-hint" class:valid={urlValidationResult.valid} class:invalid={!urlValidationResult.valid}>
                    {urlValidationResult.valid ? '✓ Valid image URL' : `✗ ${urlValidationResult.error}`}
                  </span>
                {/if}
                <p class="form-hint">
                  Supports Discord, Twitter/X, Bluesky, Imgur, and direct image URLs.
                </p>
              </div>
            {:else}
              <!-- Local filename input -->
              {#if editingItem}
                <div class="form-group">
                  <span class="form-label">Filename</span>
                  <p class="form-hint">
                    Filename is locked for local items. To change the file, update the source
                    in <code>static/rox_page_assets/gallery/</code> and re-sync.
                  </p>
                </div>
              {:else}
                <div class="form-group" class:has-error={fieldErrors.filename}>
                  <label for="filename">Filename</label>
                  <input
                    id="filename"
                    type="text"
                    placeholder="lg_rox_fanart.webp"
                    bind:value={formFilename}
                    oninput={(e) => handleFilenameChange(e.currentTarget.value)}
                    aria-invalid={!!fieldErrors.filename}
                    aria-describedby={fieldErrors.filename ? 'filename-error' : undefined}
                  />
                  {#if fieldErrors.filename}
                    <span id="filename-error" class="field-error" transition:slide>{fieldErrors.filename}</span>
                  {/if}
                  <p class="form-hint">
                    Use prefix: <code>lg_</code> (large), <code>mdh_</code> (medium-h), 
                    <code>mdv_</code> (medium-v), or <code>sm_</code> (small).
                    File must exist in <code>static/rox_page_assets/gallery/</code>
                  </p>
                </div>
              {/if}
            {/if}

            <!-- Caption -->
            <div class="form-group" class:has-error={fieldErrors.caption}>
              <label for="caption">Caption *</label>
              <input
                id="caption"
                type="text"
                placeholder="Rox being cute"
                bind:value={formCaption}
                aria-invalid={!!fieldErrors.caption}
                aria-describedby={fieldErrors.caption ? 'caption-error' : undefined}
              />
              {#if fieldErrors.caption}
                <span id="caption-error" class="field-error" transition:slide>{fieldErrors.caption}</span>
              {/if}
            </div>

            <!-- Alt text -->
            <div class="form-group" class:has-error={fieldErrors.alt}>
              <label for="alt">Alt Text (accessibility)</label>
              <input
                id="alt"
                type="text"
                placeholder="Description for screen readers"
                bind:value={formAlt}
                aria-invalid={!!fieldErrors.alt}
                aria-describedby={fieldErrors.alt ? 'alt-error' : undefined}
              />
              {#if fieldErrors.alt}
                <span id="alt-error" class="field-error" transition:slide>{fieldErrors.alt}</span>
              {:else if formCaption && !formAlt}
                <button class="auto-fill-btn" onclick={() => formAlt = formCaption} type="button">
                  Use caption as alt text
                </button>
              {/if}
            </div>

            <!-- Tags -->
            <div class="form-group" class:has-error={fieldErrors.tags}>
              <label for="tags">Tags (comma-separated)</label>
              <input
                id="tags"
                type="text"
                placeholder="fanart, commission, chibi"
                bind:value={formTags}
                aria-invalid={!!fieldErrors.tags}
                aria-describedby={fieldErrors.tags ? 'tags-error' : 'tags-hint'}
              />
              {#if fieldErrors.tags}
                <span id="tags-error" class="field-error" transition:slide>{fieldErrors.tags}</span>
              {:else}
                <p id="tags-hint" class="form-hint">Separate tags with commas</p>
              {/if}
            </div>

            <!-- Size -->
            <div class="form-group">
              <label for="size">Grid Size</label>
              <select id="size" bind:value={formSize}>
                {#each SIZE_OPTIONS as option}
                  <option value={option.value}>{option.label} — {option.description}</option>
                {/each}
              </select>
            </div>

            <!-- Published toggle -->
            <div class="form-group checkbox">
              <label>
                <input type="checkbox" bind:checked={formPublished} />
                <span class="check-visual"></span>
                <span class="check-label">Published (visible in gallery)</span>
              </label>
            </div>
          </div>

          <footer class="modal-footer">
            <button class="btn-secondary" onclick={closeModal} type="button" disabled={isSaving}>Cancel</button>
            <button class="btn-primary" onclick={saveItem} disabled={formValidating || isSaving} type="button">
              {#if isSaving}
                <span class="spinner-small"></span>
                Saving...
              {:else}
                {editingItem ? '💾 Save Changes' : '✨ Add to Gallery'}
              {/if}
            </button>
          </footer>
        </div>
      </div>
    {/if}
  </div>
</AdminAuth>

<style>
  /* ============================================
     GALLERY ADMIN - Sketchbook Aesthetic
     ============================================ */

  .gallery-admin {
    max-width: 1400px;
    margin: 0 auto;
    padding: 2rem;
    min-height: 100vh;
    overflow-x: hidden;
    /* Subtle notebook paper texture */
    background-image: 
      linear-gradient(var(--color-rule-blue, #e8f4f8) 1px, transparent 1px);
    background-size: 100% 2rem;
    background-position: 0 0;
  }

  /* Header - Sketchbook Title Area */
  .admin-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: 2rem;
    padding-bottom: 1.5rem;
    border-bottom: 2px solid var(--color-ink, #2d3436);
    position: relative;
  }

  .admin-header::after {
    content: '';
    position: absolute;
    bottom: -6px;
    left: 0;
    right: 0;
    height: 2px;
    background: repeating-linear-gradient(
      90deg,
      var(--color-ink, #2d3436) 0px,
      var(--color-ink, #2d3436) 8px,
      transparent 8px,
      transparent 12px
    );
    opacity: 0.3;
  }

  .title-wrapper {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .sketch-icon {
    font-size: 2.5rem;
    transform: rotate(-5deg);
    filter: drop-shadow(2px 2px 0 rgba(0,0,0,0.1));
  }

  .page-title {
    font-family: var(--font-family-serif, Georgia, serif);
    font-size: 2rem;
    font-weight: 600;
    color: var(--color-ink, #2d3436);
    margin: 0;
    letter-spacing: -0.02em;
  }

  .page-subtitle {
    font-size: 0.9rem;
    color: var(--color-ink-muted, #636e72);
    margin: 0.25rem 0 0 0;
    font-style: italic;
  }

  .add-btn {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1.25rem;
    background: var(--color-accent-coral, #e07a5f);
    color: white;
    border: none;
    border-radius: 4px;
    font-weight: 600;
    font-size: 0.95rem;
    cursor: pointer;
    transition: all 0.2s ease;
    box-shadow: 
      0 2px 0 rgba(0,0,0,0.1),
      0 4px 6px rgba(0,0,0,0.1);
    transform: translateY(-1px);
  }

  .add-btn:hover {
    background: #d66a55;
    transform: translateY(-2px);
    box-shadow: 
      0 3px 0 rgba(0,0,0,0.1),
      0 6px 12px rgba(0,0,0,0.15);
  }

  .add-btn:active {
    transform: translateY(0);
    box-shadow: 0 1px 0 rgba(0,0,0,0.1);
  }

  .btn-icon {
    font-size: 1.25rem;
    line-height: 1;
  }

  /* Filters - Washi Tape Style */
  .filters {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2rem;
    padding: 1rem 1.5rem;
    background: 
      linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(250,248,245,0.9) 100%);
    border-radius: 8px;
    box-shadow: 
      0 1px 3px rgba(0,0,0,0.05),
      inset 0 1px 0 rgba(255,255,255,0.8);
    border: 1px solid var(--color-border, #dfe6e9);
    position: relative;
  }

  .filters::before {
    content: '';
    position: absolute;
    top: -4px;
    left: 20px;
    width: 60px;
    height: 16px;
    background: linear-gradient(135deg, 
      rgba(224, 122, 95, 0.3) 0%, 
      rgba(224, 122, 95, 0.5) 50%,
      rgba(224, 122, 95, 0.3) 100%
    );
    transform: rotate(-2deg);
    border-radius: 2px;
    pointer-events: none;
  }

  .filter-row {
    display: flex;
    align-items: center;
    gap: 1.5rem;
  }

  .filter-group {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .filter-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--color-ink-muted, #636e72);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .filter-select {
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--color-border, #dfe6e9);
    border-radius: 6px;
    background: var(--color-paper, #fff);
    font-size: 0.875rem;
    color: var(--color-ink, #2d3436);
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .filter-select:hover {
    border-color: var(--color-accent-coral, #e07a5f);
  }

  .filter-select:focus {
    outline: none;
    border-color: var(--color-accent-coral, #e07a5f);
    box-shadow: 0 0 0 3px rgba(224, 122, 95, 0.1);
  }

  .results-count {
    display: flex;
    align-items: baseline;
    gap: 0.375rem;
    padding: 0.5rem 1rem;
    background: var(--color-paper-dark, #f8f9fa);
    border-radius: 6px;
    border: 1px dashed var(--color-border, #dfe6e9);
  }

  .count-number {
    font-size: 1.25rem;
    font-weight: 700;
    color: var(--color-accent-coral, #e07a5f);
  }

  .count-label {
    font-size: 0.8rem;
    color: var(--color-ink-muted, #636e72);
  }

  .refresh-btn {
    padding: 0.5rem;
    background: transparent;
    border: 1px solid var(--color-border, #dfe6e9);
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.15s ease;
    color: var(--color-ink-muted, #636e72);
  }

  .refresh-btn:hover {
    background: var(--color-paper-dark, #f8f9fa);
    border-color: var(--color-accent-coral, #e07a5f);
    color: var(--color-accent-coral, #e07a5f);
  }

  .refresh-icon {
    width: 1.25rem;
    height: 1.25rem;
  }

  .refresh-icon.spinning {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  /* Error Banner */
  .error-banner {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 1rem 1.25rem;
    margin-bottom: 1.5rem;
    background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%);
    border: 1px solid #fecaca;
    border-radius: 8px;
    color: #b91c1c;
    box-shadow: 0 2px 4px rgba(185, 28, 28, 0.1);
  }

  .error-dismiss {
    margin-left: auto;
    background: none;
    border: none;
    font-size: 1.5rem;
    color: #b91c1c;
    cursor: pointer;
    padding: 0 0.25rem;
    line-height: 1;
    transition: color 0.15s ease;
  }

  .error-dismiss:hover {
    color: #7f1d1d;
  }

  /* Warning Banner */
  .warning-banner {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.875rem 1rem;
    margin-bottom: 1.5rem;
    background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
    border: 1px solid #fde68a;
    border-radius: 8px;
    color: #92400e;
    box-shadow: 0 2px 4px rgba(146, 64, 14, 0.08);
  }

  .warning-icon {
    font-size: 1.1rem;
  }

  .unregistered-section {
    margin-bottom: 1.5rem;
    padding: 1rem;
    border: 1px solid var(--color-border, #dfe6e9);
    border-radius: 10px;
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(248, 249, 250, 0.9) 100%);
  }

  .unregistered-head h2 {
    margin: 0;
    font-size: 1rem;
    color: var(--color-ink, #2d3436);
  }

  .unregistered-head p {
    margin: 0.25rem 0 0;
    font-size: 0.875rem;
    color: var(--color-ink-muted, #636e72);
  }

  .unregistered-list {
    margin-top: 0.875rem;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 0.75rem;
  }

  .unregistered-card {
    display: grid;
    grid-template-rows: auto auto auto;
    border: 1px dashed var(--color-border, #dfe6e9);
    border-radius: 8px;
    background: var(--color-paper, #fff);
    overflow: hidden;
  }

  .unregistered-preview {
    aspect-ratio: 4/3;
    background: var(--color-paper-dark, #f8f9fa);
    overflow: hidden;
  }

  .unregistered-preview img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .unregistered-body {
    padding: 0.625rem 0.75rem 0.5rem;
  }

  .unregistered-title {
    margin: 0;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--color-ink, #2d3436);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .unregistered-filename {
    margin: 0.25rem 0 0;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.75rem;
    color: var(--color-ink-muted, #636e72);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .add-db-btn {
    margin: 0.5rem 0.75rem 0.75rem;
    padding: 0.45rem 0.6rem;
    border: 1px solid var(--color-accent-coral, #e07a5f);
    border-radius: 6px;
    background: transparent;
    color: var(--color-accent-coral, #e07a5f);
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .add-db-btn:hover {
    background: var(--color-accent-coral, #e07a5f);
    color: white;
  }

  /* Gallery Grid - Polaroid Style */
  .gallery-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 1.5rem;
  }

  /* Loading State */
  .loading-state {
    grid-column: 1 / -1;
    text-align: center;
    padding: 4rem 2rem;
    color: var(--color-ink-muted, #636e72);
  }

  .sketch-loader {
    position: relative;
    width: 60px;
    height: 60px;
    margin: 0 auto 1rem;
  }

  .loader-circle {
    width: 100%;
    height: 100%;
    border: 3px dashed var(--color-accent-coral, #e07a5f);
    border-radius: 50%;
    animation: spin 2s linear infinite;
  }

  .loader-pencil {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    font-size: 1.5rem;
  }

  /* Empty State */
  .empty-state {
    grid-column: 1 / -1;
    text-align: center;
    padding: 4rem 2rem;
    background: 
      linear-gradient(135deg, rgba(255,255,255,0.8) 0%, rgba(250,248,245,0.8) 100%);
    border-radius: 12px;
    border: 2px dashed var(--color-border, #dfe6e9);
  }

  .empty-illustration {
    position: relative;
    display: inline-block;
    margin-bottom: 1.5rem;
  }

  .empty-icon {
    font-size: 4rem;
    display: block;
  }

  .empty-doodle {
    position: absolute;
    top: -10px;
    right: -20px;
    width: 40px;
    height: 40px;
    border: 2px solid var(--color-accent-coral, #e07a5f);
    border-radius: 50%;
    opacity: 0.3;
  }

  .empty-title {
    font-family: var(--font-family-serif, Georgia, serif);
    font-size: 1.5rem;
    color: var(--color-ink, #2d3436);
    margin: 0 0 0.5rem 0;
  }

  .empty-text {
    color: var(--color-ink-muted, #636e72);
    margin: 0 0 1.5rem 0;
  }

  .add-btn-secondary {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.625rem 1.25rem;
    background: var(--color-accent-coral, #e07a5f);
    color: white;
    border: none;
    border-radius: 6px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .add-btn-secondary:hover {
    background: #d66a55;
    transform: translateY(-1px);
  }

  /* Gallery Card - Polaroid Style */
  .gallery-card {
    background: var(--color-paper, #fff);
    border-radius: 4px;
    overflow: visible;
    transition: all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
    box-shadow: 
      0 1px 3px rgba(0,0,0,0.08),
      0 4px 12px rgba(0,0,0,0.05);
    position: relative;
    /* Slight random rotation for natural feel */
    transform: rotate(calc(var(--card-index, 0) * 0.5deg - 1deg));
  }

  .gallery-card:nth-child(even) {
    transform: rotate(calc(var(--card-index, 0) * 0.5deg + 0.5deg));
  }

  .gallery-card:hover {
    transform: rotate(0deg) translateY(-4px);
    box-shadow: 
      0 8px 24px rgba(0,0,0,0.12),
      0 2px 8px rgba(0,0,0,0.08);
    z-index: 10;
  }

  .gallery-card.unpublished {
    opacity: 0.7;
    filter: grayscale(0.3);
  }

  /* Washi Tape Decoration */
  .tape {
    position: absolute;
    top: -8px;
    left: 50%;
    transform: translateX(-50%) rotate(-1deg);
    width: 80px;
    height: 24px;
    background: linear-gradient(135deg,
      rgba(224, 122, 95, 0.4) 0%,
      rgba(224, 122, 95, 0.6) 50%,
      rgba(224, 122, 95, 0.4) 100%
    );
    border-radius: 2px;
    z-index: 20;
    box-shadow: 0 1px 2px rgba(0,0,0,0.1);
  }

  .tape::after {
    content: '';
    position: absolute;
    inset: 0;
    background-image: repeating-linear-gradient(
      90deg,
      transparent,
      transparent 2px,
      rgba(255,255,255,0.3) 2px,
      rgba(255,255,255,0.3) 4px
    );
  }

  .card-image {
    position: relative;
    aspect-ratio: 4/3;
    overflow: hidden;
    background: var(--color-paper-dark, #f8f9fa);
    border-bottom: 1px solid var(--color-border, #dfe6e9);
  }

  .card-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.3s ease;
  }

  .gallery-card:hover .card-image img {
    transform: scale(1.03);
  }

  .no-image {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    color: var(--color-ink-muted, #636e72);
    font-size: 0.875rem;
  }

  .no-image span:first-child {
    font-size: 2rem;
  }

  .no-image.broken {
    background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%);
    color: #b91c1c;
  }

  /* Image Overlay on Hover */
  .image-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    background: rgba(0,0,0,0.6);
    opacity: 0;
    transition: opacity 0.2s ease;
  }

  .gallery-card:hover .image-overlay {
    opacity: 1;
  }

  .overlay-btn {
    padding: 0.5rem 1rem;
    background: white;
    border: none;
    border-radius: 4px;
    font-size: 0.8rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.15s ease;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  }

  .overlay-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0,0,0,0.3);
  }

  .overlay-btn.edit:hover {
    background: #dbeafe;
    color: #1e40af;
  }

  .overlay-btn.hide:hover {
    background: #fee2e2;
    color: #b91c1c;
  }

  .overlay-btn.hide.show {
    background: #dcfce7;
    color: #166534;
  }

  .overlay-btn.hide.show:hover {
    background: #bbf7d0;
  }

  /* Card Badges */
  .card-badges {
    position: absolute;
    top: 0.5rem;
    left: 0.5rem;
    display: flex;
    gap: 0.375rem;
    flex-wrap: wrap;
  }

  .badge {
    padding: 0.25rem 0.5rem;
    font-size: 0.65rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.02em;
    border-radius: 4px;
    background: rgba(255,255,255,0.95);
    border: 1px solid rgba(0,0,0,0.1);
    box-shadow: 0 1px 2px rgba(0,0,0,0.1);
    backdrop-filter: blur(4px);
  }

  .badge.kind-local {
    background: rgba(219, 234, 254, 0.95);
    color: #1e40af;
  }

  .badge.kind-remote {
    background: rgba(252, 231, 243, 0.95);
    color: #9d174d;
  }

  .host-badge {
    background: var(--host-color, var(--color-ink-muted)) !important;
    color: white !important;
    border-color: transparent;
  }

  .hidden-badge {
    background: rgba(254, 226, 226, 0.95);
    color: #991b1b;
  }

  .broken-badge {
    background: rgba(254, 226, 226, 0.95);
    color: #991b1b;
  }

  /* Card Content */
  .card-content {
    padding: 1rem;
  }

  .card-title {
    font-family: var(--font-family-serif, Georgia, serif);
    font-size: 1rem;
    font-weight: 600;
    color: var(--color-ink, #2d3436);
    margin: 0 0 0.5rem 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .card-meta {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
  }

  .size-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.25rem 0.5rem;
    font-size: 0.7rem;
    background: var(--color-paper-dark, #f8f9fa);
    border-radius: 4px;
    color: var(--color-ink-muted, #636e72);
    border: 1px solid var(--color-border, #dfe6e9);
  }

  .card-tags {
    display: flex;
    gap: 0.375rem;
    flex-wrap: wrap;
    margin-top: 0.5rem;
  }

  .tag {
    padding: 0.125rem 0.375rem;
    font-size: 0.7rem;
    background: var(--color-paper-dark, #f8f9fa);
    border-radius: 4px;
    color: var(--color-ink-muted, #636e72);
  }

  .tag-more {
    padding: 0.125rem 0.375rem;
    font-size: 0.7rem;
    color: var(--color-ink-faint, #b2bec3);
  }

  /* Modal */
  .modal-overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(4px);
  }

  .modal {
    width: 100%;
    max-width: 520px;
    max-height: 90dvh;
    background: var(--color-paper, #fff);
    border-radius: 8px;
    box-shadow: 
      0 20px 60px rgba(0,0,0,0.3),
      0 0 0 1px rgba(0,0,0,0.05);
    display: flex;
    flex-direction: column;
    position: relative;
  }

  /* Modal tape decoration */
  .modal::before {
    content: '';
    position: absolute;
    top: -10px;
    left: 50%;
    transform: translateX(-50%) rotate(1deg);
    width: 100px;
    height: 28px;
    background: linear-gradient(135deg,
      rgba(129, 178, 154, 0.5) 0%,
      rgba(129, 178, 154, 0.7) 50%,
      rgba(129, 178, 154, 0.5) 100%
    );
    border-radius: 2px;
    z-index: 10;
    box-shadow: 0 1px 3px rgba(0,0,0,0.15);
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1.25rem 1.5rem 1rem;
    border-bottom: 2px solid var(--color-border, #dfe6e9);
  }

  .modal-title-wrapper {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .modal-icon {
    font-size: 1.5rem;
  }

  .modal-header h2 {
    font-family: var(--font-family-serif, Georgia, serif);
    font-size: 1.25rem;
    margin: 0;
    color: var(--color-ink, #2d3436);
  }

  .close-btn {
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: 1px solid var(--color-border, #dfe6e9);
    font-size: 1.5rem;
    color: var(--color-ink-muted, #636e72);
    cursor: pointer;
    border-radius: 6px;
    transition: all 0.15s ease;
  }

  .close-btn:hover {
    background: #fee2e2;
    border-color: #fecaca;
    color: #b91c1c;
  }

  .modal-body {
    padding: 1.5rem;
    overflow-y: auto;
  }

  .form-error {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.875rem 1rem;
    margin-bottom: 1rem;
    background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%);
    border: 1px solid #fecaca;
    border-radius: 6px;
    color: #b91c1c;
    font-size: 0.875rem;
  }

  .form-conflict {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 0.875rem;
    margin-bottom: 1rem;
    background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
    border: 1px solid #bfdbfe;
    border-radius: 6px;
    color: #1e3a8a;
    font-size: 0.85rem;
  }

  .conflict-btn {
    margin-left: auto;
    padding: 0.25rem 0.5rem;
    font-size: 0.75rem;
    border: 1px solid #93c5fd;
    background: #eff6ff;
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .conflict-btn:hover {
    background: #dbeafe;
  }

  .form-group {
    margin-bottom: 1.25rem;
  }

  .form-group.has-error input {
    border-color: #ef4444;
    background-color: #fef2f2;
  }

  .form-group.checkbox {
    margin-top: 1.5rem;
  }

  .form-group.checkbox label {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    font-weight: normal;
    cursor: pointer;
  }

  .form-group label {
    display: block;
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--color-ink, #2d3436);
    margin-bottom: 0.5rem;
  }

  .form-group input[type="text"],
  .form-group input[type="url"],
  .form-group select {
    width: 100%;
    padding: 0.625rem 0.875rem;
    border: 1px solid var(--color-border, #dfe6e9);
    border-radius: 6px;
    font-size: 0.9375rem;
    background: var(--color-paper, #fff);
    transition: all 0.15s ease;
  }

  .form-group input:focus,
  .form-group select:focus {
    outline: none;
    border-color: var(--color-accent-coral, #e07a5f);
    box-shadow: 0 0 0 3px rgba(224, 122, 95, 0.1);
  }

  /* Custom checkbox */
  .form-group.checkbox input[type="checkbox"] {
    position: absolute;
    opacity: 0;
    width: 0;
    height: 0;
  }

  .check-visual {
    width: 20px;
    height: 20px;
    border: 2px solid var(--color-border, #dfe6e9);
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.15s ease;
  }

  .form-group.checkbox input[type="checkbox"]:checked + .check-visual {
    background: var(--color-accent-coral, #e07a5f);
    border-color: var(--color-accent-coral, #e07a5f);
  }

  .form-group.checkbox input[type="checkbox"]:checked + .check-visual::after {
    content: '✓';
    color: white;
    font-size: 0.75rem;
    font-weight: bold;
  }

  .check-label {
    font-size: 0.9rem;
    color: var(--color-ink, #2d3436);
  }

  .field-error {
    display: block;
    font-size: 0.8rem;
    color: #dc2626;
    margin-top: 0.375rem;
  }

  .form-hint {
    font-size: 0.8rem;
    color: var(--color-ink-muted, #636e72);
    margin: 0.5rem 0 0 0;
  }

  .form-hint code {
    padding: 0.125rem 0.375rem;
    background: var(--color-paper-dark, #f8f9fa);
    border-radius: 4px;
    font-size: 0.75rem;
    font-family: monospace;
  }

  .validation-hint {
    display: block;
    font-size: 0.8rem;
    margin-top: 0.5rem;
  }

  .validation-hint.valid {
    color: #15803d;
  }

  .validation-hint.invalid {
    color: #b91c1c;
  }

  .spinner-small {
    display: inline-block;
    width: 0.875rem;
    height: 0.875rem;
    border: 2px solid currentColor;
    border-top-color: transparent;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin-right: 0.5rem;
    vertical-align: middle;
  }

  .auto-fill-btn {
    margin-top: 0.5rem;
    padding: 0.375rem 0.625rem;
    font-size: 0.75rem;
    background: var(--color-paper-dark, #f8f9fa);
    border: 1px solid var(--color-border, #dfe6e9);
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.15s ease;
    color: var(--color-ink-muted, #636e72);
  }

  .auto-fill-btn:hover {
    background: var(--color-accent-coral, #e07a5f);
    border-color: var(--color-accent-coral, #e07a5f);
    color: white;
  }

  .mode-toggle {
    display: flex;
    gap: 0.75rem;
  }

  .mode-btn {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.375rem;
    padding: 1rem;
    background: var(--color-paper-dark, #f8f9fa);
    border: 2px solid var(--color-border, #dfe6e9);
    border-radius: 8px;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .mode-btn span {
    font-size: 1.5rem;
  }

  .mode-btn:hover {
    border-color: var(--color-accent-coral, #e07a5f);
  }

  .mode-btn.active {
    background: var(--color-accent-coral, #e07a5f);
    color: white;
    border-color: var(--color-accent-coral, #e07a5f);
    box-shadow: 0 4px 12px rgba(224, 122, 95, 0.3);
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
    padding: 1rem 1.5rem;
    border-top: 1px solid var(--color-border, #dfe6e9);
    background: var(--color-paper-dark, #f8f9fa);
    border-radius: 0 0 8px 8px;
  }

  .btn-secondary {
    padding: 0.625rem 1.25rem;
    background: white;
    border: 1px solid var(--color-border, #dfe6e9);
    border-radius: 6px;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.15s ease;
    color: var(--color-ink, #2d3436);
  }

  .btn-secondary:hover {
    background: var(--color-paper-dark, #f8f9fa);
    border-color: var(--color-ink-muted, #636e72);
  }

  .btn-secondary:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .btn-primary {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.625rem 1.5rem;
    background: var(--color-accent-coral, #e07a5f);
    color: white;
    border: none;
    border-radius: 6px;
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
    box-shadow: 0 2px 4px rgba(224, 122, 95, 0.3);
  }

  .btn-primary:hover:not(:disabled) {
    background: #d66a55;
    transform: translateY(-1px);
    box-shadow: 0 4px 8px rgba(224, 122, 95, 0.4);
  }

  .btn-primary:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  @media (max-width: 640px) {
    .gallery-admin {
      padding: 1rem;
    }

    .admin-header {
      flex-direction: column;
      align-items: flex-start;
      gap: 1rem;
    }

    .add-btn {
      width: 100%;
      justify-content: center;
    }

    .page-title {
      font-size: 1.5rem;
    }

    .filters {
      flex-direction: column;
      align-items: stretch;
      gap: 0.75rem;
      padding: 0.75rem 1rem;
    }

    .filter-row {
      flex-direction: column;
      align-items: stretch;
      gap: 0.75rem;
    }

    .refresh-btn {
      align-self: flex-end;
    }

    .gallery-grid {
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
    }

    .gallery-card {
      transform: none !important;
    }

    .image-overlay {
      opacity: 1;
      background: linear-gradient(transparent 60%, rgba(0,0,0,0.7));
      align-items: flex-end;
      padding-bottom: 0.75rem;
    }

    .overlay-btn {
      padding: 0.375rem 0.75rem;
      font-size: 0.75rem;
    }

    .modal {
      max-height: 95dvh;
    }

    .modal-body {
      padding: 1rem;
    }

    .modal-footer {
      padding: 0.75rem 1rem;
    }

    .mode-toggle {
      flex-direction: column;
      gap: 0.5rem;
    }

    .mode-btn {
      flex-direction: row;
      padding: 0.75rem 1rem;
    }
  }

  @media (max-width: 400px) {
    .gallery-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
