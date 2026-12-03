<script lang="ts">
	import { onMount } from 'svelte';
	import { parseSaved } from './workroom';

	let { slug, tone = 'light' }: { slug: string; tone?: 'light' | 'dark' } = $props();

	let saved = $state<string[]>([]);
	let ready = $state(false);
	const key = 'rox-workroom-saved-v1';
	const active = $derived(saved.includes(slug));

	function read() {
		try {
			saved = parseSaved(localStorage.getItem(key));
		} catch {
			saved = [];
		}
	}

	onMount(() => {
		read();
		ready = true;
		addEventListener('storage', read);
		return () => removeEventListener('storage', read);
	});

	function toggle() {
		const list = active ? saved.filter((item) => item !== slug) : [slug, ...saved].slice(0, 80);
		saved = list;
		try {
			localStorage.setItem(key, JSON.stringify(list));
			dispatchEvent(new StorageEvent('storage', { key }));
		} catch {
			ready = false;
		}
	}
</script>

{#if ready}
	<button
		class={['save-toggle', `tone-${tone}`]}
		aria-pressed={active}
		type="button"
		onclick={toggle}
	>
		<span class="flag-icon" aria-hidden="true">{active ? '✓' : '＋'}</span>
		{active ? 'Saved on this device' : 'Save on this device'}
	</button>
{/if}

<style>
	.save-toggle {
		cursor: pointer;
		min-height: 44px;
		padding: 0 0.9rem;
		display: inline-flex;
		align-items: center;
		gap: 0.42rem;
		font: inherit;
		font-size: 0.86rem;
		font-weight: 600;
		transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
	}

	.save-toggle.tone-light {
		background: transparent;
		border: 1px solid rgba(21, 29, 43, 0.34);
		color: var(--rox-ink);
	}

	.save-toggle.tone-light:hover {
		background: rgba(21, 29, 43, 0.06);
	}

	.save-toggle.tone-dark {
		background: transparent;
		border: 1px solid rgba(197, 207, 223, 0.32);
		color: var(--rox-ivory-text);
	}

	.save-toggle.tone-dark:hover {
		border-color: var(--rox-lamp);
		color: var(--rox-lamp-bright);
	}

	.save-toggle[aria-pressed='true'] {
		background: var(--rox-tab);
		border-color: #d3b534;
		color: var(--rox-tab-ink);
		font-weight: 700;
	}

	.save-toggle[aria-pressed='true']:hover {
		background: #fae26f;
	}

	.flag-icon {
		font-weight: 700;
	}
</style>
