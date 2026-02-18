<script lang="ts">
  import AdminAuth from '$lib/comp/admin/AdminAuth.svelte';
  import GlossLabel from '$lib/comp/admin/GlossLabel.svelte';
  import { authHeaders, handleAuthFailure as _handleAuthFailure, parseApiError } from '$lib/admin/auth-helpers';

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
  let authenticated = $state(false);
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

  async function handleAuthFailure(res: Response): Promise<boolean> {
    return _handleAuthFailure(res, adminAuth);
  }

  async function loadCards() {
    loading = true;
    error = null;
    try {
      const res = await fetch('/api/admin/lore/cards', { headers: authHeaders() });
      if (await handleAuthFailure(res)) return;
      if (!res.ok) throw new Error(parseApiError(await res.json(), 'Failed to load cards'));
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
      if (!res.ok) throw new Error(parseApiError(await res.json(), 'Failed to load blocks'));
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
      if (!res.ok) throw new Error(parseApiError(await res.json(), 'Failed to reset'));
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
      if (!res.ok) throw new Error(parseApiError(await res.json(), 'Failed to rollback'));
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
      if (!res.ok) throw new Error(parseApiError(await res.json(), 'Failed to create block'));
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
      if (!res.ok) throw new Error(parseApiError(await res.json(), 'Failed to delete block'));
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

  function handleConnect() {
    authenticated = true;
    loadCards();
    loadBlocks();
  }

  function handleDisconnect() {
    authenticated = false;
    cards = [];
    blocks = [];
    selectedCard = null;
    error = null;
  }
</script>

<div class="admin-page">
  <header class="page-header paper-surface depth-2">
    <div class="header-decoration left"></div>
    <div class="header-decoration right"></div>
    <h1 class="font-serif">
      <GlossLabel primary="Lore Chronicles" gloss="Lore Edits Admin" className="font-serif" />
    </h1>
    <div class="header-divider"></div>
    <p class="header-subtitle font-sans">Index of Histories & Card Metadata</p>
  </header>

  <AdminAuth bind:this={adminAuth} onConnect={handleConnect} onDisconnect={handleDisconnect}>
    {#snippet children()}
      {#if error}
        <div class="error-banner">{error}</div>
      {/if}

      <div class="content-grid">
        <!-- Left: Cards List -->
        <aside class="cards-panel paper-surface depth-1">
          <h2 class="panel-title font-serif">
            <GlossLabel primary="Chapters" gloss="Lore Cards" className="font-serif" />
          </h2>
          <ul class="card-list">
            {#each cards as card}
              <li class="card-list-item">
                <button
                  class="card-item paper-surface depth-1"
                  class:selected={selectedCard?.key === card.key}
                  onclick={() => selectedCard = card}
                >
                  <div class="card-accent"></div>
                  <div class="card-content">
                    <span class="card-key font-sans">{card.key}</span>
                    <span class="card-title font-serif">{card.title}</span>
                  </div>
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
                <div class="header-actions">
                  <h2 class="font-serif">{selectedCard.title}</h2>
                  <p class="detail-key font-sans">Index: <span class="bg-paper-dark px-2 py-0.5 rounded text-[0.65rem]">{selectedCard.key}</span></p>
                </div>
                <button class="btn-reset font-sans" onclick={() => resetCard(selectedCard!.key)} disabled={loading}>
                  Reset to Default
                </button>
              </header>

              <div class="detail-content">
                <h3 class="section-title font-serif">Current Content</h3>
                <div class="content-paper paper-surface depth-1">
                  <p class="content-preview">{selectedCard.content}</p>
                </div>
                {#if selectedCard.updatedBy}
                  <p class="detail-meta font-sans">
                    Last edit by: <button title="Click to copy full ID" onclick={() => copyToClipboard(selectedCard?.updatedBy?.editorId || '', 'Editor ID')} class="meta-code">{maskId(selectedCard.updatedBy.editorId)}</button>
                    (IP: <button title="Click to copy full IP" onclick={() => copyToClipboard(selectedCard?.updatedBy?.ipHash || '', 'IP Hash')} class="meta-code">{maskId(selectedCard.updatedBy.ipHash)}</button>)
                    <span class="meta-date">at {formatDate(selectedCard.updatedAt)}</span>
                  </p>
                {/if}
              </div>

              <div class="history-section">
                <h3 class="section-title font-serif">Edit History ({selectedCard.history.length})</h3>
                {#if selectedCard.history.length === 0}
                  <div class="empty-state history-empty paper-surface">
                    <div class="empty-icon text-3xl opacity-20 mb-2">📜</div>
                    <p class="font-serif italic opacity-60">The archives are currently silent...</p>
                    <p class="text-[0.65rem] opacity-40 uppercase tracking-widest mt-1">No past revisions recorded</p>
                  </div>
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
                            <span class="history-label">Title:</span> "{entry.prevTitle}" → "{entry.newTitle}"
                          </p>
                          <div class="history-meta font-sans">
                            <span class="meta-label">Editor:</span> <button title="Click to copy full ID" onclick={() => copyToClipboard(entry.editorId || '', 'Editor ID')} class="meta-code">{maskId(entry.editorId)}</button>
                            <span class="meta-sep">|</span>
                            <span class="meta-label">IP:</span> <button title="Click to copy full IP" onclick={() => copyToClipboard(entry.ipHash || '', 'IP Hash')} class="meta-code">{maskId(entry.ipHash)}</button>
                            {#if entry.editorId || entry.ipHash}
                              <button 
                                class="btn-prefill-block ml-3" 
                                onclick={() => prefillBlockForm(entry.editorId, entry.ipHash)}
                              >
                                Stamp Ban
                              </button>
                            {/if}
                          </div>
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
          <h2 class="panel-title font-serif">
            <p class="font-serif">Block List</p>
          </h2>
          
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
              <div class="empty-state blocks-empty">
                <div class="empty-icon text-2xl opacity-20 mb-1">🛡️</div>
                <p class="font-serif italic opacity-50">No active restrictions</p>
              </div>
            {/if}
          </ul>
        </aside>
      </div>
    {/snippet}
  </AdminAuth>
</div>

<style>
  .admin-page {
    display: flex;
    flex-direction: column;
    gap: 2rem;
  }

  .page-header {
    text-align: center;
    padding: 1.5rem;
    margin-bottom: 0.5rem;
    position: relative;
    background-image: linear-gradient(to bottom, rgba(255,255,255,0.4), transparent);
  }

  .header-decoration {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    width: 40px;
    height: 40px;
    opacity: 0.2;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%232C3E50' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 2L9 8l1 4 2 2 2-2 1-4-3-6zM12 22v-8M9 22h6'/%3E%3C/svg%3E");
    background-size: contain;
    background-repeat: no-repeat;
  }

  .header-decoration.left { left: 2rem; }
  .header-decoration.right { right: 2rem; transform: translateY(-50%) scaleX(-1); }

  .header-divider {
    width: 60px;
    height: 1px;
    background: var(--color-border);
    margin: 0.75rem auto;
    position: relative;
  }

  .header-divider::after {
    content: '◈';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: var(--color-paper);
    padding: 0 0.5rem;
    font-size: 0.6rem;
    color: var(--color-border);
  }

  .page-header h1 {
    margin: 0;
    font-size: 2rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--color-ink-blue);
  }

  .header-subtitle {
    margin: 0;
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.15em;
    color: var(--color-text-muted);
    font-weight: 500;
  }

  .content-grid {
    display: grid;
    grid-template-columns: 260px 1fr 320px;
    gap: 2rem;
    align-items: start;
  }

  @media (max-width: 1200px) {
    .content-grid {
      grid-template-columns: 1fr 1fr;
    }

    .cards-panel {
      grid-column: 1 / -1;
    }
  }

  @media (max-width: 768px) {
    .content-grid {
      grid-template-columns: 1fr;
      gap: 1rem;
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
    gap: 1rem;
  }

  .card-list-item {
    perspective: 1000px;
  }

  .card-item {
    width: 100%;
    position: relative;
    padding: 0;
    text-align: left;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    display: flex;
    overflow: hidden;
  }

  .card-item:hover {
    transform: translateX(4px) translateY(-2px);
    box-shadow: 0 4px 12px rgba(93, 64, 55, 0.1);
  }

  .card-item.selected {
    transform: translateX(8px);
    border-color: var(--color-ink-blue);
    box-shadow: -4px 4px 12px rgba(44, 62, 80, 0.12);
  }

  .card-accent {
    width: 4px;
    background: var(--color-border);
    transition: background 0.3s ease;
  }

  .card-item.selected .card-accent {
    background: var(--color-ink-blue);
  }

  .card-content {
    padding: 0.75rem 1rem;
    flex: 1;
  }

  .card-key {
    display: block;
    font-size: 0.65rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--color-text-muted);
    margin-bottom: 0.125rem;
  }

  .card-title {
    display: block;
    font-size: 1rem;
    font-weight: 600;
    color: var(--color-text);
  }

  .detail-panel {
    padding: 1.5rem;
    min-height: 400px;
  }

  .detail-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-bottom: 1.25rem;
    padding-bottom: 0.75rem;
    border-bottom: 1.5px solid var(--color-paper-edge);
  }

  .detail-header h2 {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 700;
  }

  .detail-key {
    margin: 0.25rem 0 0;
    font-size: 0.7rem;
    color: var(--color-text-muted);
  }

  .bg-paper-dark {
    background: var(--color-paper-dark);
  }

  .section-title {
    margin: 0 0 0.75rem;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--color-text);
  }

  .content-paper {
    padding: 2rem;
    background-image: 
      linear-gradient(rgba(255,255,255,0.4), transparent),
      url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.6' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
    background-blend-mode: overlay;
    position: relative;
    border-radius: 2px;
  }

  .content-preview {
    margin: 0;
    font-size: 1rem;
    line-height: 1.8;
    color: var(--color-text);
    position: relative;
    z-index: 1;
    word-break: break-word;
    overflow-wrap: anywhere;
  }

  .detail-meta {
    margin: 1.25rem 0 0;
    font-size: 0.75rem;
    color: var(--color-text-muted);
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .meta-code {
    background: var(--color-paper-dark);
    padding: 0.25rem 0.5rem;
    border: 1px solid var(--color-border);
    border-radius: 3px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 0.7rem;
    color: var(--color-ink-blue);
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .meta-code:hover {
    background: var(--color-paper);
    border-color: var(--color-ink-blue);
    color: var(--color-ink-blue);
  }

  .meta-date {
    opacity: 0.8;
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
    padding: 1.25rem;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 4px;
    position: relative;
    box-shadow: 0 1px 3px rgba(0,0,0,0.02);
    transition: all 0.2s ease;
  }

  .history-item:hover {
    border-color: var(--color-border);
    box-shadow: 0 4px 12px rgba(93, 64, 55, 0.08);
    transform: translateY(-1px);
  }

  .history-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.75rem;
  }

  .history-action {
    font-size: 0.6rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    padding: 0.25rem 0.75rem;
    border-radius: 99px;
  }

  .history-action.action-edit {
    background: #eef2ff;
    color: var(--color-ink-blue);
    border: 1px solid #c7d2fe;
  }

  .history-action.action-admin_reset {
    background: #fffbe6;
    color: #b45309;
    border: 1px solid #ffe58f;
  }

  .history-action.action-admin_rollback {
    background: #f5f3ff;
    color: #7c3aed;
    border: 1px solid #ddd6fe;
  }

  .history-date {
    font-size: 0.75rem;
    font-weight: 500;
    color: var(--color-text-muted);
  }

  .history-body {
    font-size: 0.875rem;
  }

  .history-label {
    font-weight: 600;
    color: var(--color-text-muted);
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .history-change {
    margin: 0 0 0.75rem;
    line-height: 1.4;
    word-break: break-word;
    overflow-wrap: anywhere;
  }

  .history-meta {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
    color: var(--color-text-muted);
    font-size: 0.75rem;
    background: var(--color-paper-edge);
    padding: 0.375rem 0.75rem;
    border-radius: 4px;
    width: fit-content;
    max-width: 100%;
  }

  .meta-label {
    opacity: 0.7;
    font-size: 0.65rem;
    font-weight: 600;
    text-transform: uppercase;
  }

  .meta-sep {
    opacity: 0.2;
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
    padding: 0.5rem 0.75rem;
    font-size: 0.875rem;
    border: none;
    border-bottom: 1.5px solid var(--color-border);
    border-radius: 0;
    background: transparent;
    transition: all 0.2s ease;
  }

  .admin-input:focus {
    outline: none;
    border-bottom-color: var(--color-ink-blue);
    background: rgba(44, 62, 80, 0.02);
  }

  .btn-block {
    padding: 0.75rem;
    font-size: 0.8rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    background: #fffbeb;
    border: 2px double #991b1b;
    border-radius: 4px;
    color: #991b1b;
    cursor: pointer;
    transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
  }

  .btn-block:hover:not(:disabled) {
    transform: rotate(1deg) scale(1.02);
    box-shadow: 0 4px 12px rgba(153, 27, 27, 0.15);
  }

  .btn-reset {
    padding: 0.375rem 0.75rem;
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    background: transparent;
    border: 1.5px solid #b45309;
    border-radius: 4px;
    color: #b45309;
    cursor: pointer;
    transition: all 0.2s ease;
    opacity: 0.7;
  }

  .btn-reset:hover:not(:disabled) {
    background: #fffbeb;
    opacity: 1;
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(180, 83, 9, 0.1);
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
    padding: 3rem 1rem;
    text-align: center;
    color: var(--color-text-muted);
    font-size: 0.875rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }

  .history-empty {
    background-color: var(--color-paper-edge);
    border-style: dashed;
    margin-top: 1rem;
  }

  .blocks-empty {
    padding: 2rem 1rem;
  }

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  @media (max-width: 640px) {
    .page-header {
      padding: 1rem;
    }

    .page-header h1 {
      font-size: 1.5rem;
    }

    .detail-panel {
      padding: 1rem;
    }

    .cards-panel,
    .blocks-panel {
      padding: 0.75rem;
    }

    .history-item {
      padding: 0.875rem;
    }

    .card-list {
      gap: 0.5rem;
    }

    .detail-header {
      flex-direction: column;
      align-items: flex-start;
    }

    .history-header {
      flex-direction: column;
      align-items: flex-start;
      gap: 0.375rem;
    }
  }
</style>
