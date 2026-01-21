<script lang="ts">
  import AdminAuth from '$lib/comp/admin/AdminAuth.svelte';

  interface LoreHistoryEntry {
    at: string;
    editorId?: string;
    ipHash?: string;
    prevTitle: string;
    prevContent: string;
    newTitle: string;
    newContent: string;
    action: 'edit' | 'admin_reset' | 'admin_rollback';
  }

  interface LoreCard {
    key: string;
    title: string;
    content: string;
    updatedAt: string;
    updatedBy?: { editorId?: string; ipHash?: string };
    history: LoreHistoryEntry[];
    defaultTitle: string;
    defaultContent: string;
  }

  interface LoreBlock {
    id: string;
    editorId?: string;
    ipHash?: string;
    reason?: string;
    createdAt: string;
    expiresAt?: string;
  }

  let adminAuth: AdminAuth;
  let token = $state('');
  let loading = $state(false);
  let error = $state<string | null>(null);

  let cards = $state<LoreCard[]>([]);
  let blocks = $state<LoreBlock[]>([]);
  let selectedCard = $state<LoreCard | null>(null);

  // Block form
  let blockEditorId = $state('');
  let blockIpHash = $state('');
  let blockReason = $state('');
  let blockExpiresDays = $state<number | null>(null);
  let prefillMessage = $state('');

  function prefillBlockForm(editorId?: string, ipHash?: string) {
    if (!editorId && !ipHash) return;
    blockEditorId = editorId || '';
    blockIpHash = ipHash || '';
    blockReason = 'Abuse in lore edits';
    blockExpiresDays = null;
    
    prefillMessage = 'Form prefilled';
    setTimeout(() => prefillMessage = '', 3000);

    const form = document.getElementById('block-form');
    if (form) {
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      form.querySelector('input')?.focus();
    }
  }

  function copyToClipboard(text: string, label: string) {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      prefillMessage = `Copied ${label}`;
      setTimeout(() => prefillMessage = '', 3000);
    });
  }

  function authHeaders() {
    return { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
  }

  async function handleAuthFailure(res: Response): Promise<boolean> {
    if (res.status !== 401 && res.status !== 403) return false;
    adminAuth?.handleAuthFailure();
    return true;
  }

  async function loadCards() {
    loading = true;
    error = null;
    try {
      const res = await fetch('/api/admin/lore/cards', { headers: authHeaders() });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to load cards');
      const data = await res.json();
      cards = data.cards;
      if (cards.length > 0 && !selectedCard) {
        selectedCard = cards[0];
      }
    } catch (e: any) {
      error = e.message;
    } finally {
      loading = false;
    }
  }

  async function loadBlocks() {
    try {
      const res = await fetch('/api/admin/lore/blocks', { headers: authHeaders() });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to load blocks');
      const data = await res.json();
      blocks = data.blocks;
    } catch (e: any) {
      error = e.message;
    }
  }

  async function resetCard(key: string) {
    if (!confirm('Reset this card to default content?')) return;
    loading = true;
    try {
      const res = await fetch(`/api/admin/lore/${key}/reset`, {
        method: 'POST',
        headers: authHeaders()
      });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to reset');
      await loadCards();
    } catch (e: any) {
      error = e.message;
    } finally {
      loading = false;
    }
  }

  async function rollbackCard(key: string, historyIndex: number) {
    if (!confirm('Rollback to this version?')) return;
    loading = true;
    try {
      const res = await fetch(`/api/admin/lore/${key}/rollback`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ historyIndex })
      });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to rollback');
      await loadCards();
    } catch (e: any) {
      error = e.message;
    } finally {
      loading = false;
    }
  }

  async function createBlock() {
    if (!blockEditorId && !blockIpHash) {
      error = 'Must specify editor ID or IP hash';
      return;
    }
    loading = true;
    try {
      const body: any = { reason: blockReason || undefined };
      if (blockEditorId) body.editorId = blockEditorId;
      if (blockIpHash) body.ipHash = blockIpHash;
      if (blockExpiresDays && blockExpiresDays > 0) {
        body.expiresAt = new Date(Date.now() + blockExpiresDays * 24 * 60 * 60 * 1000).toISOString();
      }
      const res = await fetch('/api/admin/lore/blocks', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(body)
      });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to create block');
      blockEditorId = '';
      blockIpHash = '';
      blockReason = '';
      blockExpiresDays = null;
      await loadBlocks();
    } catch (e: any) {
      error = e.message;
    } finally {
      loading = false;
    }
  }

  async function deleteBlock(id: string) {
    if (!confirm('Remove this block?')) return;
    loading = true;
    try {
      const res = await fetch(`/api/admin/lore/blocks/${id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error((await res.json()).error || 'Failed to delete block');
      await loadBlocks();
    } catch (e: any) {
      error = e.message;
    } finally {
      loading = false;
    }
  }

  function formatDate(iso: string): string {
    return new Date(iso).toLocaleString();
  }

  function maskId(id?: string): string {
    if (!id) return '—';
    if (id.length <= 8) return id;
    return id.slice(0, 4) + '…' + id.slice(-4);
  }

  function handleConnect(t: string) {
    token = t;
    loadCards();
    loadBlocks();
  }

  function handleDisconnect() {
    token = '';
    cards = [];
    blocks = [];
    selectedCard = null;
    error = null;
  }
</script>

<div class="admin-page">
  <header class="page-header paper-surface depth-1">
    <h1 class="font-serif">Lore Chronicles</h1>
    <p class="header-subtitle font-sans">Manage lore cards, view edit history, and moderate users</p>
  </header>

  <AdminAuth bind:this={adminAuth} onConnect={handleConnect} onDisconnect={handleDisconnect}>
    {#snippet children()}
      {#if error}
        <div class="error-banner">{error}</div>
      {/if}

      <div class="content-grid">
        <!-- Left: Cards List -->
        <aside class="cards-panel paper-surface depth-1">
          <h2 class="panel-title font-serif">Chapters</h2>
          <ul class="card-list">
            {#each cards as card}
              <li>
                <button
                  class="card-item"
                  class:selected={selectedCard?.key === card.key}
                  onclick={() => selectedCard = card}
                >
                  <span class="card-key">{card.key}</span>
                  <span class="card-title">{card.title}</span>
                </button>
              </li>
            {/each}
          </ul>
        </aside>

        <!-- Center: Card Details & History -->
        <main class="detail-panel paper-surface depth-1">
          {#if selectedCard}
            <div class="card-detail">
              <header class="detail-header">
                <div>
                  <h2 class="font-serif">{selectedCard.title}</h2>
                  <p class="detail-key">Key: <code>{selectedCard.key}</code></p>
                </div>
                <button class="btn-reset" onclick={() => resetCard(selectedCard!.key)} disabled={loading}>
                  Reset to Default
                </button>
              </header>

              <div class="detail-content">
                <h3 class="section-title font-serif">Current Content</h3>
                <p class="content-preview">{selectedCard.content}</p>
                {#if selectedCard.updatedBy}
                  <p class="detail-meta">
                    Last edit by: <code>{maskId(selectedCard.updatedBy.editorId)}</code> 
                    (IP: <code>{maskId(selectedCard.updatedBy.ipHash)}</code>)
                    at {formatDate(selectedCard.updatedAt)}
                  </p>
                {/if}
              </div>

              <div class="history-section">
                <h3 class="section-title font-serif">Edit History ({selectedCard.history.length})</h3>
                {#if selectedCard.history.length === 0}
                  <p class="empty-state">No edit history yet</p>
                {:else}
                  <ul class="history-list">
                    {#each selectedCard.history.slice().reverse() as entry, i}
                      {@const realIndex = selectedCard.history.length - 1 - i}
                      <li class="history-item">
                        <div class="history-header">
                          <span class="history-action action-{entry.action}">{entry.action}</span>
                          <span class="history-date">{formatDate(entry.at)}</span>
                        </div>
                        <div class="history-body">
                          <p class="history-change">
                            <strong>Title:</strong> "{entry.prevTitle}" → "{entry.newTitle}"
                          </p>
                          <p class="history-meta">
                            Editor: <code title="Click to copy full ID" onclick={() => copyToClipboard(entry.editorId || '', 'Editor ID')} class="cursor-pointer">{maskId(entry.editorId)}</code> 
                            | IP: <code title="Click to copy full IP" onclick={() => copyToClipboard(entry.ipHash || '', 'IP Hash')} class="cursor-pointer">{maskId(entry.ipHash)}</code>
                            {#if entry.editorId || entry.ipHash}
                              <button 
                                class="btn-prefill-block ml-2" 
                                onclick={() => prefillBlockForm(entry.editorId, entry.ipHash)}
                              >
                                Stamp Ban
                              </button>
                            {/if}
                          </p>
                        </div>
                        {#if entry.action === 'edit'}
                          <button 
                            class="btn-rollback" 
                            onclick={() => rollbackCard(selectedCard!.key, realIndex)}
                            disabled={loading}
                          >
                            Rollback to Previous
                          </button>
                        {/if}
                      </li>
                    {/each}
                  </ul>
                {/if}
              </div>
            </div>
          {:else}
            <p class="empty-state">Select a card to view details</p>
          {/if}
        </main>

        <!-- Right: Blocks Panel -->
        <aside id="block-form" class="blocks-panel paper-surface depth-1">
          <h2 class="panel-title font-serif">Block List</h2>
          
          <div class="block-form">
            <header class="flex justify-between items-center mb-2">
              <h3 class="form-title m-0">Add Block</h3>
              {#if prefillMessage}
                <span class="text-[0.65rem] text-ink-blue animate-pulse">{prefillMessage}</span>
              {/if}
            </header>
            <input
              type="text"
              bind:value={blockEditorId}
              placeholder="Editor ID..."
              class="admin-input"
            />
            <input
              type="text"
              bind:value={blockIpHash}
              placeholder="IP Hash..."
              class="admin-input"
            />
            <input
              type="text"
              bind:value={blockReason}
              placeholder="Reason (optional)..."
              class="admin-input"
            />
            <input
              type="number"
              bind:value={blockExpiresDays}
              placeholder="Expires in days (empty = permanent)"
              class="admin-input"
              min="1"
            />
            <button class="btn-block" onclick={createBlock} disabled={loading}>
              Add Block
            </button>
          </div>

          <ul class="block-list">
            {#each blocks as block}
              <li class="block-item">
                <div class="block-info">
                  {#if block.editorId}
                    <p><strong>Editor:</strong> <code>{maskId(block.editorId)}</code></p>
                  {/if}
                  {#if block.ipHash}
                    <p><strong>IP:</strong> <code>{maskId(block.ipHash)}</code></p>
                  {/if}
                  {#if block.reason}
                    <p class="block-reason">{block.reason}</p>
                  {/if}
                  <p class="block-meta">
                    Created: {formatDate(block.createdAt)}
                    {#if block.expiresAt}
                      <br/>Expires: {formatDate(block.expiresAt)}
                    {:else}
                      <br/><em>Permanent</em>
                    {/if}
                  </p>
                </div>
                <button class="btn-unblock" onclick={() => deleteBlock(block.id)} disabled={loading}>
                  Remove
                </button>
              </li>
            {/each}
            {#if blocks.length === 0}
              <p class="empty-state">No active blocks</p>
            {/if}
          </ul>
        </aside>
      </div>
    {/snippet}
  </AdminAuth>
</div>

<style>
  .admin-page {
    padding: 2rem;
  }

  .page-header {
    text-align: center;
    padding: 2rem;
    margin-bottom: 1.5rem;
  }

  .page-header h1 {
    margin: 0;
    font-size: 1.75rem;
    color: var(--color-text);
  }

  .header-subtitle {
    margin: 0.5rem 0 0;
    font-size: 0.875rem;
    color: var(--color-text-muted);
  }

  .error-banner {
    padding: 0.75rem 1rem;
    margin-bottom: 1rem;
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-radius: 4px;
    color: #b91c1c;
    font-size: 0.875rem;
  }

  .content-grid {
    display: grid;
    grid-template-columns: 200px 1fr 280px;
    gap: 1.5rem;
    align-items: start;
  }

  @media (max-width: 1200px) {
    .content-grid {
      grid-template-columns: 1fr;
    }
  }

  .panel-title {
    margin: 0 0 1rem;
    font-size: 1rem;
    font-weight: 600;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid var(--color-border);
  }

  .cards-panel {
    padding: 1rem;
  }

  .card-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .card-item {
    width: 100%;
    padding: 0.625rem 0.75rem;
    text-align: left;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 2px;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .card-item:hover {
    background: var(--color-paper-dark);
  }

  .card-item.selected {
    background: var(--color-sky-blue);
    border-color: var(--color-ink-blue);
  }

  .card-key {
    display: block;
    font-size: 0.65rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--color-text-muted);
  }

  .card-title {
    display: block;
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--color-text);
  }

  .detail-panel {
    padding: 1.5rem;
    min-height: 400px;
  }

  .detail-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 1.5rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid var(--color-border);
  }

  .detail-header h2 {
    margin: 0;
    font-size: 1.25rem;
  }

  .detail-key {
    margin: 0.25rem 0 0;
    font-size: 0.75rem;
    color: var(--color-text-muted);
  }

  .detail-key code {
    background: var(--color-paper-dark);
    padding: 0.125rem 0.375rem;
    border-radius: 2px;
  }

  .section-title {
    margin: 0 0 0.75rem;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--color-text);
  }

  .content-preview {
    margin: 0;
    padding: 1rem;
    background: var(--color-paper-dark);
    border-radius: 4px;
    font-size: 0.875rem;
    line-height: 1.6;
    white-space: pre-wrap;
  }

  .detail-meta {
    margin: 0.75rem 0 0;
    font-size: 0.75rem;
    color: var(--color-text-muted);
  }

  .detail-meta code {
    background: var(--color-paper-dark);
    padding: 0.125rem 0.25rem;
    border-radius: 2px;
    font-size: 0.7rem;
  }

  .detail-content {
    margin-bottom: 2rem;
  }

  .history-section {
    margin-top: 1.5rem;
  }

  .history-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .history-item {
    padding: 0.875rem;
    background: var(--color-paper-dark);
    border-radius: 4px;
    border-left: 3px solid var(--color-border);
  }

  .history-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.5rem;
  }

  .history-action {
    font-size: 0.65rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 0.125rem 0.5rem;
    border-radius: 2px;
    background: var(--color-paper);
  }

  .history-action.action-edit {
    color: var(--color-ink-blue);
    border: 1px solid var(--color-ink-blue);
  }

  .history-action.action-admin_reset {
    color: #b45309;
    border: 1px solid #b45309;
  }

  .history-action.action-admin_rollback {
    color: #7c3aed;
    border: 1px solid #7c3aed;
  }

  .history-date {
    font-size: 0.7rem;
    color: var(--color-text-muted);
  }

  .history-body {
    font-size: 0.8rem;
  }

  .history-change {
    margin: 0 0 0.25rem;
  }

  .history-meta {
    margin: 0;
    font-size: 0.7rem;
    color: var(--color-text-muted);
  }

  .history-meta code {
    background: var(--color-paper);
    padding: 0.125rem 0.25rem;
    border-radius: 2px;
  }

  .btn-rollback {
    margin-top: 0.5rem;
    padding: 0.25rem 0.5rem;
    font-size: 0.7rem;
    background: transparent;
    border: 1px dashed var(--color-border);
    border-radius: 2px;
    color: var(--color-text-muted);
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .btn-rollback:hover:not(:disabled) {
    border-color: var(--color-ink-blue);
    color: var(--color-ink-blue);
  }

  .btn-prefill-block {
    padding: 0.125rem 0.5rem;
    font-size: 0.6rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    background: #fffbeb; /* Warm paper background */
    border: 1.5px double #991b1b; /* Stamp-like double border */
    border-radius: 2px;
    color: #991b1b;
    cursor: pointer;
    transition: all 0.15s ease;
    opacity: 0.8;
  }

  .btn-prefill-block:hover {
    background: #fef2f2;
    opacity: 1;
    transform: rotate(-1deg) scale(1.02); /* Slight stamp tilt */
    box-shadow: 0 2px 4px rgba(153, 27, 27, 0.1);
  }

  .cursor-pointer {
    cursor: pointer;
  }

  .ml-2 {
    margin-left: 0.5rem;
  }

  .blocks-panel {
    padding: 1rem;
  }

  .block-form {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.875rem;
    margin-bottom: 1rem;
    background: var(--color-paper-dark);
    border-radius: 4px;
  }

  .form-title {
    margin: 0 0 0.5rem;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--color-text);
  }

  .admin-input {
    padding: 0.375rem 0.5rem;
    font-size: 0.8rem;
    border: 1px solid var(--color-border);
    border-radius: 2px;
    background: var(--color-paper);
  }

  .admin-input:focus {
    outline: none;
    border-color: var(--color-ink-blue);
  }

  .btn-block {
    padding: 0.5rem;
    font-size: 0.8rem;
    background: #b91c1c;
    border: none;
    border-radius: 2px;
    color: white;
    cursor: pointer;
    transition: background 0.15s ease;
  }

  .btn-block:hover:not(:disabled) {
    background: #991b1b;
  }

  .btn-reset {
    padding: 0.375rem 0.75rem;
    font-size: 0.75rem;
    background: transparent;
    border: 1px solid #b45309;
    border-radius: 2px;
    color: #b45309;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .btn-reset:hover:not(:disabled) {
    background: #fffbeb;
  }

  .block-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .block-item {
    padding: 0.75rem;
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-radius: 4px;
  }

  .block-info p {
    margin: 0 0 0.25rem;
    font-size: 0.75rem;
  }

  .block-info code {
    background: white;
    padding: 0.125rem 0.25rem;
    border-radius: 2px;
    font-size: 0.7rem;
  }

  .block-reason {
    font-style: italic;
    color: #b91c1c;
  }

  .block-meta {
    color: var(--color-text-muted);
    font-size: 0.65rem !important;
  }

  .btn-unblock {
    margin-top: 0.5rem;
    padding: 0.25rem 0.5rem;
    font-size: 0.7rem;
    background: transparent;
    border: 1px solid var(--color-border);
    border-radius: 2px;
    color: var(--color-text-muted);
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .btn-unblock:hover:not(:disabled) {
    border-color: #16a34a;
    color: #16a34a;
  }

  .empty-state {
    padding: 2rem;
    text-align: center;
    color: var(--color-text-muted);
    font-size: 0.875rem;
    font-style: italic;
  }

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
