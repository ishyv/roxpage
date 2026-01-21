<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    children: import('svelte').Snippet;
    onConnect?: (token: string) => void;
    onDisconnect?: () => void;
  }

  let { children, onConnect, onDisconnect }: Props = $props();

  const ADMIN_TOKEN_STORAGE_KEY = 'rox_admin_token';

  let token = $state('');
  let loading = $state(false);
  let error = $state<string | null>(null);
  let connected = $state(false);

  function authHeaders() {
    return { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
  }

  function persistToken() {
    try {
      localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    } catch {
      // ignore
    }
  }

  function clearPersistedToken() {
    try {
      localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  async function connect() {
    if (!token.trim()) {
      error = 'Please enter an admin token.';
      return;
    }
    loading = true;
    error = null;
    try {
      // Validate token by calling a simple admin endpoint
      const res = await fetch('/api/admin/lore/cards', { headers: authHeaders() });
      if (res.status === 401 || res.status === 403) {
        clearPersistedToken();
        error = 'Invalid admin token.';
        return;
      }
      if (!res.ok) {
        throw new Error('Failed to validate token');
      }
      connected = true;
      persistToken();
      onConnect?.(token);
    } catch (e: any) {
      error = e.message || 'Connection failed';
    } finally {
      loading = false;
    }
  }

  function disconnect() {
    clearPersistedToken();
    token = '';
    error = null;
    connected = false;
    onDisconnect?.();
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && token.trim() && !loading) {
      connect();
    }
  }

  onMount(() => {
    try {
      const saved = localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
      if (saved) {
        token = saved;
        connect();
      }
    } catch {
      // ignore
    }
  });

  // Expose authHeaders for child pages
  export function getAuthHeaders() {
    return authHeaders();
  }

  export function getToken() {
    return token;
  }

  export function isConnected() {
    return connected;
  }

  export function handleAuthFailure() {
    clearPersistedToken();
    connected = false;
    error = 'Session expired. Please reconnect.';
  }
</script>

{#if connected}
  {@render children()}
{:else}
  <div class="auth-gate">
    <div class="auth-card">
      <h2 class="auth-title font-serif">Admin Access</h2>
      
      {#if error}
        <p class="auth-error">{error}</p>
      {/if}

      <div class="auth-form">
        <input
          type="password"
          bind:value={token}
          onkeydown={handleKeydown}
          placeholder="Enter admin token..."
          class="auth-input"
          disabled={loading}
        />
        <button 
          class="auth-btn" 
          onclick={connect} 
          disabled={loading || !token.trim()}
        >
          {loading ? '...' : 'Connect'}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .auth-gate {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 300px;
    padding: 2rem;
  }

  .auth-card {
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 4px;
    padding: 1.5rem 2rem;
    max-width: 360px;
    width: 100%;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  }

  .auth-title {
    margin: 0 0 1rem;
    font-size: 1rem;
    font-weight: 600;
    text-align: center;
    color: var(--color-text);
  }

  .auth-error {
    margin: 0 0 0.75rem;
    padding: 0.5rem 0.75rem;
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-radius: 2px;
    color: #b91c1c;
    font-size: 0.75rem;
    text-align: center;
  }

  .auth-form {
    display: flex;
    gap: 0.5rem;
  }

  .auth-input {
    flex: 1;
    padding: 0.5rem 0.625rem;
    font-size: 0.8rem;
    border: 1px solid var(--color-border);
    border-radius: 2px;
    background: var(--color-paper);
  }

  .auth-input:focus {
    outline: none;
    border-color: var(--color-ink-blue);
  }

  .auth-btn {
    padding: 0.5rem 0.875rem;
    font-size: 0.75rem;
    background: var(--color-ink-blue);
    border: 1px solid var(--color-ink-blue);
    border-radius: 2px;
    color: var(--color-paper);
    cursor: pointer;
    transition: background 0.15s ease;
  }

  .auth-btn:hover:not(:disabled) {
    background: #1e4bcc;
  }

  .auth-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
