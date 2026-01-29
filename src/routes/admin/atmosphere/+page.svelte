<script lang="ts">
	import { onMount } from 'svelte';
	import AdminAuth from '$lib/comp/admin/AdminAuth.svelte';
	import { atmosphereRuntime } from '$lib/atmosphere/runtime.svelte';
	import {
		ATMOSPHERE_DEFAULTS,
		CONTROL_METADATA,
		type AtmosphereKey,
		type AtmosphereConfig,
	} from '$lib/atmosphere/registry';

	let authRef: any;

	type SaveStatus = 'idle' | 'unsaved' | 'saving' | 'saved' | 'error';
	let saveStatus = $state<SaveStatus>('idle');
	let saveError = $state<string | null>(null);

	// Local working copy for the admin UI
	let localConfig = $state<AtmosphereConfig>({ ...ATMOSPHERE_DEFAULTS });
	let serverConfig = $state<AtmosphereConfig>({ ...ATMOSPHERE_DEFAULTS });

	// Validation errors for individual fields
	let errors = $state<Record<string, string>>({});

	// Debounced preview update
	let previewDebounceTimeout: number | null = null;

	// Load config from server when authenticated
	async function loadFromServer() {
		try {
			const res = await fetch('/api/admin/atmosphere');
			if (res.status === 401) {
				authRef?.handleAuthFailure();
				return;
			}
			if (!res.ok) {
				throw new Error('Failed to load config');
			}
			const config = await res.json();
			localConfig = { ...config };
			serverConfig = { ...config };
			saveStatus = 'idle';
		} catch (err: any) {
			console.error('Failed to load atmosphere config:', err);
			saveStatus = 'error';
			saveError = 'Failed to load configuration';
		}
	}

	// Save config to server
	async function saveToServer() {
		saveStatus = 'saving';
		saveError = null;

		try {
			const res = await fetch('/api/admin/atmosphere', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(localConfig),
			});

			if (res.status === 401) {
				authRef?.handleAuthFailure();
				return;
			}
			if (!res.ok) {
				throw new Error('Failed to save');
			}

			const newConfig = await res.json();
			serverConfig = { ...newConfig };
			localConfig = { ...newConfig };
			saveStatus = 'saved';

			// Apply to runtime immediately
			atmosphereRuntime.replaceConfig(newConfig, true);

			// Clear saved status after 2s
			setTimeout(() => {
				if (saveStatus === 'saved') {
					saveStatus = 'idle';
				}
			}, 2000);
		} catch (err: any) {
			console.error('Failed to save atmosphere config:', err);
			saveStatus = 'error';
			saveError = err.message || 'Failed to save configuration';
		}
	}

	// Revert to server state
	function revertChanges() {
		localConfig = { ...serverConfig };
		atmosphereRuntime.replaceConfig(serverConfig, false);
		saveStatus = 'idle';
		errors = {};
	}

	// Reset to defaults
	function resetToDefaults() {
		localConfig = { ...ATMOSPHERE_DEFAULTS };
		updatePreview();
		saveStatus = 'unsaved';
	}

	// Update live preview (debounced)
	function updatePreview() {
		if (previewDebounceTimeout !== null) {
			clearTimeout(previewDebounceTimeout);
		}

		previewDebounceTimeout = window.setTimeout(() => {
			atmosphereRuntime.applyPatch(localConfig, true);
		}, 100);
	}

	// Handle input change
	function handleChange(key: AtmosphereKey, value: any) {
		// Type conversion based on expected type
		const defaultValue = ATMOSPHERE_DEFAULTS[key];
		let typedValue: any = value;

		if (typeof defaultValue === 'boolean') {
			typedValue = value;
		} else if (typeof defaultValue === 'number') {
			typedValue = parseFloat(value);
			if (isNaN(typedValue)) {
				errors[key] = 'Must be a number';
				return;
			}
		} else if (typeof defaultValue === 'string') {
			typedValue = value;
		}

		// Update local config
		localConfig[key] = typedValue;
		delete errors[key];

		// Mark as unsaved
		if (JSON.stringify(localConfig) !== JSON.stringify(serverConfig)) {
			saveStatus = 'unsaved';
		} else {
			saveStatus = 'idle';
		}

		// Update preview
		updatePreview();
	}

	// Group controls by category
	const groupedControls = $derived(() => {
		const groups: Record<string, Array<{ key: AtmosphereKey; meta: typeof CONTROL_METADATA[AtmosphereKey] }>> = {};

		for (const [key, meta] of Object.entries(CONTROL_METADATA) as Array<[AtmosphereKey, typeof CONTROL_METADATA[AtmosphereKey]]>) {
			if (!groups[meta.group]) {
				groups[meta.group] = [];
			}
			groups[meta.group].push({ key, meta });
		}

		// Sort controls within each group by order
		for (const group of Object.values(groups)) {
			group.sort((a, b) => a.meta.order - b.meta.order);
		}

		return groups;
	});

	onMount(() => {
		// Mark as admin mode to avoid toast spam
		atmosphereRuntime.setAdminMode(true);
		loadFromServer();

		return () => {
			atmosphereRuntime.setAdminMode(false);
		};
	});
</script>

<AdminAuth bind:this={authRef}>
	<div class="atmosphere-admin">
		<header class="admin-header">
			<h1 class="admin-title font-serif">Atmosphere Mixer</h1>
			<div class="status-bar">
				<span class="status-indicator" class:unsaved={saveStatus === 'unsaved'} class:saving={saveStatus === 'saving'} class:saved={saveStatus === 'saved'} class:error={saveStatus === 'error'}>
					{#if saveStatus === 'idle'}
						Ready
					{:else if saveStatus === 'unsaved'}
						Unsaved changes
					{:else if saveStatus === 'saving'}
						Saving...
					{:else if saveStatus === 'saved'}
						✓ Saved
					{:else if saveStatus === 'error'}
						⚠ Error
					{/if}
				</span>
				{#if saveError}
					<span class="error-msg">{saveError}</span>
				{/if}
			</div>
		</header>

		<div class="controls-bar">
			<button class="btn btn-primary" onclick={saveToServer} disabled={saveStatus === 'saving' || saveStatus === 'idle'}>
				{saveStatus === 'saving' ? 'Saving...' : 'Save'}
			</button>
			<button class="btn btn-secondary" onclick={revertChanges} disabled={saveStatus === 'idle'}>
				Revert
			</button>
			<button class="btn btn-secondary" onclick={resetToDefaults}>
				Reset to Defaults
			</button>
		</div>

		<div class="mixer-board">
			{#each Object.entries(groupedControls()) as [groupName, controls]}
				<section class="mixer-section">
					<h2 class="section-title">{groupName}</h2>
					<div class="control-grid">
						{#each controls as { key, meta }}
							<div class="control-item">
								<label class="control-label" for={key}>
									{meta.label}
									{#if meta.hint}
										<span class="hint">{meta.hint}</span>
									{/if}
								</label>

								{#if meta.type === 'toggle'}
									<label class="toggle-switch">
										<input
											type="checkbox"
											id={key}
											checked={localConfig[key] as boolean}
											onchange={(e) => handleChange(key, e.currentTarget.checked)}
										/>
										<span class="slider"></span>
									</label>
								{:else if meta.type === 'opacity'}
									<div class="slider-group">
										<input
											type="range"
											id={key}
											min="0"
											max="1"
											step="0.01"
											value={localConfig[key] as number}
											oninput={(e) => handleChange(key, e.currentTarget.value)}
											class="range-slider"
										/>
										<input
											type="number"
											value={localConfig[key] as number}
											min="0"
											max="1"
											step="0.01"
											oninput={(e) => handleChange(key, e.currentTarget.value)}
											class="numeric-input"
										/>
									</div>
								{:else if meta.type === 'number' || meta.type === 'integer'}
									<input
										type="number"
										id={key}
										value={localConfig[key] as number}
										min="0"
										step={meta.type === 'integer' ? '1' : '0.1'}
										oninput={(e) => handleChange(key, e.currentTarget.value)}
										class="text-input"
									/>
								{:else}
									<input
										type="text"
										id={key}
										value={localConfig[key] as string}
										oninput={(e) => handleChange(key, e.currentTarget.value)}
										class="text-input"
									/>
								{/if}

								{#if errors[key]}
									<span class="error-text">{errors[key]}</span>
								{/if}
							</div>
						{/each}
					</div>
				</section>
			{/each}
		</div>

		<footer class="admin-footer">
			<p class="hint-text">Changes preview live in other tabs via BroadcastChannel. Save to persist.</p>
		</footer>
	</div>
</AdminAuth>

<style>
	.atmosphere-admin {
		max-width: 1400px;
		margin: 0 auto;
		padding: 1rem;
	}

	.admin-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 1.5rem;
		padding-bottom: 0.75rem;
		border-bottom: 2px solid var(--color-border);
	}

	.admin-title {
		font-size: 1.5rem;
		font-weight: 600;
		margin: 0;
		color: var(--color-ink);
	}

	.status-bar {
		display: flex;
		gap: 0.75rem;
		align-items: center;
		font-size: 0.75rem;
	}

	.status-indicator {
		padding: 0.25rem 0.625rem;
		border-radius: 3px;
		background: var(--color-paper-edge);
		color: var(--color-ink-muted);
		font-weight: 500;
	}

	.status-indicator.unsaved {
		background: #fef3c7;
		color: #92400e;
	}

	.status-indicator.saving {
		background: #dbeafe;
		color: #1e40af;
	}

	.status-indicator.saved {
		background: #d1fae5;
		color: #065f46;
	}

	.status-indicator.error {
		background: #fee2e2;
		color: #991b1b;
	}

	.error-msg {
		color: #991b1b;
		font-size: 0.7rem;
	}

	.controls-bar {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 1.5rem;
	}

	.btn {
		padding: 0.5rem 0.875rem;
		font-size: 0.75rem;
		font-weight: 500;
		border-radius: 3px;
		border: 1px solid;
		cursor: pointer;
		transition: all 0.15s ease;
	}

	.btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.btn-primary {
		background: var(--color-ink-blue);
		border-color: var(--color-ink-blue);
		color: var(--color-paper);
	}

	.btn-primary:hover:not(:disabled) {
		background: #1e4bcc;
	}

	.btn-secondary {
		background: var(--color-paper);
		border-color: var(--color-border);
		color: var(--color-ink);
	}

	.btn-secondary:hover:not(:disabled) {
		background: var(--color-paper-edge);
	}

	.mixer-board {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
		gap: 1rem;
	}

	.mixer-section {
		background: var(--color-paper);
		border: 1px solid var(--color-border);
		border-radius: 4px;
		padding: 0.75rem;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
	}

	.section-title {
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-ink-muted);
		margin: 0 0 0.625rem;
		padding-bottom: 0.375rem;
		border-bottom: 1px solid var(--color-border);
	}

	.control-grid {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.control-item {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.control-label {
		font-size: 0.7rem;
		font-weight: 500;
		color: var(--color-ink);
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}

	.hint {
		font-size: 0.625rem;
		color: var(--color-ink-muted);
		font-weight: 400;
	}

	/* Toggle Switch */
	.toggle-switch {
		position: relative;
		display: inline-block;
		width: 42px;
		height: 22px;
		cursor: pointer;
	}

	.toggle-switch input {
		opacity: 0;
		width: 0;
		height: 0;
	}

	.slider {
		position: absolute;
		inset: 0;
		background-color: var(--color-border);
		transition: 0.2s;
		border-radius: 22px;
	}

	.slider::before {
		position: absolute;
		content: "";
		height: 16px;
		width: 16px;
		left: 3px;
		bottom: 3px;
		background-color: white;
		transition: 0.2s;
		border-radius: 50%;
	}

	.toggle-switch input:checked + .slider {
		background-color: var(--color-ink-blue);
	}

	.toggle-switch input:checked + .slider::before {
		transform: translateX(20px);
	}

	/* Range Slider */
	.slider-group {
		display: flex;
		gap: 0.5rem;
		align-items: center;
	}

	.range-slider {
		flex: 1;
		height: 6px;
		-webkit-appearance: none;
		appearance: none;
		background: var(--color-border);
		border-radius: 3px;
		outline: none;
	}

	.range-slider::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		width: 16px;
		height: 16px;
		background: var(--color-ink-blue);
		border-radius: 50%;
		cursor: pointer;
	}

	.range-slider::-moz-range-thumb {
		width: 16px;
		height: 16px;
		background: var(--color-ink-blue);
		border-radius: 50%;
		cursor: pointer;
		border: none;
	}

	.numeric-input {
		width: 60px;
		padding: 0.25rem 0.375rem;
		font-size: 0.7rem;
		border: 1px solid var(--color-border);
		border-radius: 2px;
		text-align: center;
	}

	.text-input {
		padding: 0.375rem 0.5rem;
		font-size: 0.7rem;
		border: 1px solid var(--color-border);
		border-radius: 2px;
		background: var(--color-paper);
	}

	.text-input:focus,
	.numeric-input:focus {
		outline: none;
		border-color: var(--color-ink-blue);
	}

	.error-text {
		font-size: 0.625rem;
		color: #991b1b;
		margin-top: 0.125rem;
	}

	.admin-footer {
		margin-top: 2rem;
		padding-top: 1rem;
		border-top: 1px solid var(--color-border);
	}

	.hint-text {
		font-size: 0.7rem;
		color: var(--color-ink-muted);
		text-align: center;
		margin: 0;
	}

	@media (max-width: 768px) {
		.mixer-board {
			grid-template-columns: 1fr;
		}

		.admin-header {
			flex-direction: column;
			align-items: flex-start;
			gap: 0.5rem;
		}

		.controls-bar {
			flex-wrap: wrap;
		}
	}
</style>
