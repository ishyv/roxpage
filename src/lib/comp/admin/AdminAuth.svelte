<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    children: import('svelte').Snippet;
    onConnect?: () => void;
    onDisconnect?: () => void;
  }

  let { children, onConnect, onDisconnect }: Props = $props();

  let tokenInput = $state('');
  let loading = $state(false);
  let error = $state<string | null>(null);
  let connected = $state(false);

  /**
   * Login: sends token to server, which validates and sets httpOnly session cookie.
   * The token is never stored client-side or sent in subsequent requests.
   */
  async function connect() {
    if (!tokenInput.trim()) {
      error = 'Please enter an admin token.';
      return;
    }
    loading = true;
    error = null;
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tokenInput })
      });
      
      if (res.status === 401) {
        error = 'Invalid admin token.';
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Login failed');
      }
      
      // Session cookie is now set by server
      connected = true;
      tokenInput = ''; // Clear input, token is not needed anymore
      onConnect?.();
    } catch (e: any) {
      error = e.message || 'Connection failed';
    } finally {
      loading = false;
    }
  }

  /**
   * Logout: clears the httpOnly session cookie server-side.
   */
  async function disconnect() {
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' });
    } catch {
      // ignore logout errors
    }
    tokenInput = '';
    error = null;
    connected = false;
    onDisconnect?.();
  }

  /**
   * Check if there's an existing valid session on mount.
   */
  async function checkSession() {
    try {
      const res = await fetch('/api/admin/auth/check');
      if (res.ok) {
        connected = true;
        onConnect?.();
      }
    } catch {
      // No valid session
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && tokenInput.trim() && !loading) {
      connect();
    }
  }

  onMount(() => {
    checkSession();
  });

  export function isConnected() {
    return connected;
  }

  /**
   * Called when an API request returns 401/403.
   * Clears session state and shows re-login prompt.
   */
  export function handleAuthFailure() {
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
          bind:value={tokenInput}
          onkeydown={handleKeydown}
          placeholder="Enter admin token..."
          class="auth-input"
          disabled={loading}
        />
        <button 
          class="auth-btn" 
          onclick={connect} 
          disabled={loading || !tokenInput.trim()}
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
    flex-wrap: wrap;
  }

  .auth-input {
    flex: 1 1 0;
    min-width: 0;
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

  @media (max-width: 400px) {
    .auth-card {
      padding: 1.25rem;
    }

    .auth-form {
      flex-direction: column;
    }

    .auth-btn {
      min-height: 44px;
    }
  }
</style>
