<script lang="ts">
	import { onMount } from 'svelte';
	import AdminAuth from '$lib/comp/admin/AdminAuth.svelte';
	import GlossLabel from '$lib/comp/admin/GlossLabel.svelte';
	import { authHeaders, handleAuthFailure as _handleAuthFailure, parseApiError } from '$lib/admin/auth-helpers';
	import { atmosphereRuntime } from '$lib/atmosphere/runtime.svelte';
	import {
		ATMOSPHERE_DEFAULTS,
		CONTROL_METADATA,
		type AtmosphereKey,
		type AtmosphereConfig,
	} from '$lib/atmosphere/registry';

	let adminAuth: AdminAuth;
	let authenticated = $state(false);

	type SaveStatus = 'idle' | 'unsaved' | 'saving' | 'saved' | 'error';
	let saveStatus = $state<SaveStatus>('idle');
	let saveError = $state<string | null>(null);

	// Local working copy for the admin UI
	let localConfig = $state<AtmosphereConfig>({ ...ATMOSPHERE_DEFAULTS });
	let serverConfig = $state<AtmosphereConfig>({ ...ATMOSPHERE_DEFAULTS });

	// Validation errors for individual fields
	let errors = $state<Record<string, string>>({});

	// Collapsible groups
	let collapsedGroups = $state<Record<string, boolean>>({});

	function toggleGroup(name: string) {
		collapsedGroups = { ...collapsedGroups, [name]: !collapsedGroups[name] };
	}

	function formatValue(key: AtmosphereKey): string {
		const val = localConfig[key];
		if (typeof val === 'boolean') return val ? 'On' : 'Off';
		if (typeof val === 'number') return val % 1 === 0 ? String(val) : val.toFixed(2);
		return String(val);
	}

	// Debounced preview update
	let previewDebounceTimeout: number | null = null;

	async function handleAuthFailure(res: Response): Promise<boolean> {
		return _handleAuthFailure(res, adminAuth);
	}

	// Load config from server when authenticated
	async function loadFromServer() {
		try {
			const res = await fetch('/api/admin/atmosphere', { headers: authHeaders() });
			if (await handleAuthFailure(res)) return;
			if (!res.ok) {
				throw new Error(parseApiError(await res.json(), 'Failed to load config'));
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
				headers: authHeaders(),
				body: JSON.stringify(localConfig),
			});

			if (await handleAuthFailure(res)) return;
			if (!res.ok) {
				throw new Error(parseApiError(await res.json(), 'Failed to save'));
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
		(localConfig as Record<string, unknown>)[key] = typedValue;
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
	const groupedControls = $derived.by(() => {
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

	function handleConnect() {
		authenticated = true;
		loadFromServer();
	}

	function handleDisconnect() {
		authenticated = false;
		localConfig = { ...ATMOSPHERE_DEFAULTS };
		serverConfig = { ...ATMOSPHERE_DEFAULTS };
		saveStatus = 'idle';
		saveError = null;
		errors = {};
	}

	onMount(() => {
		// Mark as admin mode to avoid toast spam
		atmosphereRuntime.setAdminMode(true);

		return () => {
			atmosphereRuntime.setAdminMode(false);
		};
	});
</script>

<div class="admin-page">
	<header class="page-header paper-surface depth-2">
		<h1 class="font-serif">
			<GlossLabel primary="Atmosphere Mixer" gloss="Layer Controls" className="font-serif" />
		</h1>
		<p class="header-subtitle font-sans">Live Preview • BroadcastChannel Sync</p>
	</header>

	<AdminAuth bind:this={adminAuth} onConnect={handleConnect} onDisconnect={handleDisconnect}>
		{#snippet children()}
			{#if saveError}
				<div class="error-banner">{saveError}</div>
			{/if}

			<div class="mixer-board paper-surface depth-1">
				<div class="panel-header">
					<h2 class="panel-title font-serif">Controls</h2>
					<span class="panel-meta">
						{Object.keys(groupedControls).length} groups •
						{Object.values(groupedControls).flat().length} parameters
					</span>
				</div>

				{#each Object.entries(groupedControls) as [groupName, controls]}
					<section class="mixer-group">
						<button
							class="group-header"
							onclick={() => toggleGroup(groupName)}
							type="button"
						>
							<div class="group-header-left">
								<span
									class="group-chevron"
									class:collapsed={collapsedGroups[groupName]}>▾</span
								>
								<div>
									<h3 class="group-title">{groupName}</h3>
									<p class="group-desc">{controls.length} control{controls.length !== 1 ? 's' : ''}</p>
								</div>
							</div>
							<div class="group-summary">
								{#each controls.slice(0, 4) as { key, meta }}
									{#if meta.type === 'toggle'}
										<span
											class="summary-dot"
											class:active={localConfig[key] as boolean}
										></span>
									{/if}
								{/each}
							</div>
						</button>

						{#if !collapsedGroups[groupName]}
							<div class="control-list">
								{#each controls as { key, meta }}
									<div class="control-row">
										<label class="control-label" for={key}>
											<span class="control-name">{meta.label}</span>
											{#if meta.hint}
												<span class="control-hint">{meta.hint}</span>
											{/if}
										</label>

										<div class="control-input">
											{#if meta.type === 'toggle'}
												<label class="toggle-switch">
													<input
														type="checkbox"
														id={key}
														checked={localConfig[key] as boolean}
														onchange={(e) =>
															handleChange(
																key,
																e.currentTarget.checked
															)}
													/>
													<span class="toggle-track"></span>
												</label>
												<span class="toggle-label">
													{localConfig[key] ? 'On' : 'Off'}
												</span>
											{:else if meta.type === 'opacity'}
												<div class="slider-group">
													<input
														type="range"
														id={key}
														min="0"
														max="1"
														step="0.01"
														value={localConfig[key] as number}
														oninput={(e) =>
															handleChange(
																key,
																e.currentTarget.value
															)}
														class="range-slider"
													/>
													<span class="slider-value">
														{Math.round(
															(localConfig[key] as number) * 100
														)}%
													</span>
												</div>
											{:else if meta.type === 'number' || meta.type === 'integer'}
												<input
													type="number"
													id={key}
													value={localConfig[key] as number}
													min="0"
													step={meta.type === 'integer' ? '1' : '0.1'}
													oninput={(e) =>
														handleChange(
															key,
															e.currentTarget.value
														)}
													class="num-input"
												/>
											{:else}
												<input
													type="text"
													id={key}
													value={localConfig[key] as string}
													oninput={(e) =>
														handleChange(
															key,
															e.currentTarget.value
														)}
													class="text-input"
												/>
											{/if}
										</div>

										{#if errors[key]}
											<span class="error-text">{errors[key]}</span>
										{/if}
									</div>
								{/each}
							</div>
						{/if}
					</section>
				{/each}
			</div>

			<div class="action-bar paper-surface depth-2">
				<div class="action-bar-left">
					<span
						class="status-pill"
						class:dirty={saveStatus === 'unsaved'}
						class:saving={saveStatus === 'saving'}
						class:saved={saveStatus === 'saved'}
						class:error={saveStatus === 'error'}
					>
						{#if saveStatus === 'idle'}
							Up to date
						{:else if saveStatus === 'unsaved'}
							Unsaved changes
						{:else if saveStatus === 'saving'}
							Saving…
						{:else if saveStatus === 'saved'}
							Saved
						{:else if saveStatus === 'error'}
							Error
						{/if}
					</span>
				</div>
				<div class="action-bar-right">
					<button
						class="btn-ghost"
						onclick={resetToDefaults}
						type="button"
					>
						Defaults
					</button>
					<button
						class="btn-ghost"
						onclick={revertChanges}
						disabled={saveStatus === 'idle'}
						type="button"
					>
						Revert
					</button>
					<button
						class="btn-primary"
						onclick={saveToServer}
						disabled={saveStatus === 'saving' || saveStatus === 'idle'}
						type="button"
					>
						{saveStatus === 'saving' ? 'Saving…' : 'Save'}
					</button>
				</div>
			</div>
		{/snippet}
	</AdminAuth>
</div>

<style>
	.admin-page {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		padding-bottom: 5rem;
	}

	.page-header {
		text-align: center;
		padding: 1.25rem;
	}

	.page-header h1 {
		margin: 0;
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--color-ink);
	}

	.header-subtitle {
		margin: 0.5rem 0 0;
		font-size: 0.75rem;
		text-transform: uppercase;
		letter-spacing: 0.12em;
		color: var(--color-ink-muted);
		font-weight: 500;
	}

	.error-banner {
		padding: 0.75rem 1rem;
		border: 1px solid var(--color-error);
		background: color-mix(in oklab, var(--color-error) 15%, transparent);
		color: var(--color-ink);
		border-radius: 4px;
		font-size: 0.8rem;
	}

	.mixer-board {
		padding: 1.25rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-width: 720px;
		margin: 0 auto;
		width: 100%;
	}

	.panel-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		padding-bottom: 0.75rem;
		border-bottom: 1px dashed var(--color-border);
		margin-bottom: 0.5rem;
	}

	.panel-title {
		margin: 0 0 0;
		font-size: 1rem;
		font-weight: 600;
		padding-bottom: 0;
		border-bottom: none;
	}

	.panel-meta {
		font-size: 0.65rem;
		color: var(--color-ink-muted);
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}

	/* Groups */
	.mixer-group {
		border: 1px solid var(--color-border-soft);
		border-radius: var(--radius-soft);
		overflow: hidden;
	}

	.group-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		padding: 0.75rem 1rem;
		background: var(--color-paper-edge);
		border: none;
		border-left: 3px solid var(--color-accent-coral);
		cursor: pointer;
		transition: background 0.15s ease;
		text-align: left;
		font: inherit;
		color: inherit;
	}

	.group-header:hover {
		background: var(--color-paper-warm);
	}

	.group-header-left {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.group-chevron {
		font-size: 0.85rem;
		color: var(--color-ink-muted);
		transition: transform 0.2s ease;
		flex-shrink: 0;
		width: 1rem;
		text-align: center;
	}

	.group-chevron.collapsed {
		transform: rotate(-90deg);
	}

	.group-title {
		margin: 0;
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--color-ink);
	}

	.group-desc {
		margin: 0.1rem 0 0;
		font-size: 0.65rem;
		color: var(--color-ink-muted);
	}

	.group-summary {
		display: flex;
		gap: 0.3rem;
		flex-shrink: 0;
	}

	.summary-dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		border: 1px solid var(--color-border);
		background: var(--color-paper);
		transition: background 0.2s ease, border-color 0.2s ease;
	}

	.summary-dot.active {
		background: var(--color-accent-coral);
		border-color: var(--color-accent-coral);
	}

	/* Control List */
	.control-list {
		display: flex;
		flex-direction: column;
		padding: 0.5rem;
		gap: 0.35rem;
	}

	.control-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-soft);
		transition: background 0.1s ease;
	}

	.control-row:hover {
		background: var(--color-paper-edge);
	}

	.control-label {
		display: flex;
		align-items: baseline;
		gap: 0.4rem;
		min-width: 0;
	}

	.control-name {
		font-size: 0.8rem;
		font-weight: 500;
		color: var(--color-ink);
		white-space: nowrap;
	}

	.control-hint {
		font-size: 0.6rem;
		color: var(--color-ink-muted);
		font-weight: 400;
	}

	.control-input {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-shrink: 0;
	}

	/* Toggle Switch */
	.toggle-switch {
		position: relative;
		display: inline-block;
		width: 38px;
		height: 20px;
		cursor: pointer;
		flex-shrink: 0;
	}

	.toggle-switch input {
		opacity: 0;
		width: 0;
		height: 0;
	}

	.toggle-track {
		position: absolute;
		inset: 0;
		background-color: var(--color-border);
		transition: background-color 0.2s ease;
		border-radius: 20px;
	}

	.toggle-track::before {
		position: absolute;
		content: '';
		height: 14px;
		width: 14px;
		left: 3px;
		bottom: 3px;
		background-color: white;
		transition: transform 0.2s ease;
		border-radius: 50%;
	}

	.toggle-switch input:checked + .toggle-track {
		background-color: var(--color-accent-coral);
	}

	.toggle-switch input:checked + .toggle-track::before {
		transform: translateX(18px);
	}

	.toggle-label {
		font-size: 0.65rem;
		color: var(--color-ink-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		font-weight: 600;
		min-width: 2rem;
	}

	/* Range Slider */
	.slider-group {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		min-width: min(160px, 100%);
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
		background: var(--color-accent-coral);
		border-radius: 50%;
		cursor: pointer;
		transition: box-shadow 0.15s ease;
	}

	.range-slider::-webkit-slider-thumb:hover {
		box-shadow: 0 0 0 4px color-mix(in oklab, var(--color-accent-coral) 20%, transparent);
	}

	.range-slider::-moz-range-thumb {
		width: 16px;
		height: 16px;
		background: var(--color-accent-coral);
		border-radius: 50%;
		cursor: pointer;
		border: none;
	}

	.slider-value {
		font-size: 0.7rem;
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono',
			'Courier New', monospace;
		color: var(--color-ink);
		min-width: 3rem;
		text-align: right;
		font-weight: 500;
	}

	/* Number & Text Inputs */
	.num-input,
	.text-input {
		padding: 0.4rem 0.6rem;
		font-size: 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: 4px;
		background: var(--color-paper);
		color: var(--color-ink);
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono',
			'Courier New', monospace;
		user-select: text;
		transition: border-color 0.15s ease;
	}

	.num-input {
		width: 80px;
		max-width: 100%;
		text-align: center;
		box-sizing: border-box;
	}

	.text-input {
		width: 120px;
		max-width: 100%;
		box-sizing: border-box;
	}

	.num-input:focus,
	.text-input:focus {
		outline: none;
		border-color: var(--color-accent-coral);
		box-shadow: 0 0 0 2px color-mix(in oklab, var(--color-accent-coral) 20%, transparent);
	}

	.error-text {
		font-size: 0.6rem;
		color: var(--color-error);
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	/* Action Bar */
	.action-bar {
		position: sticky;
		bottom: 0;
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0.75rem 1.25rem;
		border-top: 1px solid var(--color-border);
		z-index: 10;
	}

	.action-bar-left {
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	.action-bar-right {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.status-pill {
		padding: 0.25rem 0.6rem;
		border-radius: 999px;
		border: 1px solid var(--color-border);
		font-size: 0.6rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		font-weight: 600;
		color: var(--color-ink-muted);
		background: var(--color-paper-edge);
	}

	.status-pill.dirty {
		color: var(--color-text-on-dark);
		background: var(--color-accent-coral);
		border-color: var(--color-accent-coral);
	}

	.status-pill.saving {
		color: var(--color-ink);
		background: var(--color-focus);
		border-color: var(--color-focus);
	}

	.status-pill.saved {
		color: var(--color-ink);
		background: var(--color-success);
		border-color: var(--color-success);
	}

	.status-pill.error {
		color: var(--color-ink);
		background: var(--color-error);
		border-color: var(--color-error);
	}

	/* Buttons */
	.btn-primary,
	.btn-ghost {
		padding: 0.5rem 1rem;
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		font-weight: 600;
		border-radius: 4px;
		cursor: pointer;
		transition: all 0.15s ease;
	}

	.btn-primary {
		background: var(--color-accent-coral);
		border: 1px solid var(--color-accent-coral);
		color: var(--color-text-on-dark);
	}

	.btn-primary:hover:not(:disabled) {
		background: color-mix(in oklab, var(--color-accent-coral) 85%, black);
		border-color: color-mix(in oklab, var(--color-accent-coral) 85%, black);
	}

	.btn-ghost {
		background: transparent;
		border: 1px dashed var(--color-border);
		color: var(--color-ink);
	}

	.btn-ghost:hover:not(:disabled) {
		border-color: var(--color-accent-coral);
		color: var(--color-accent-coral);
	}

	.btn-primary:disabled,
	.btn-ghost:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	@media (max-width: 640px) {
		.action-bar {
			flex-direction: column;
			gap: 0.75rem;
			padding: 0.75rem;
		}

		.action-bar-left,
		.action-bar-right {
			width: 100%;
			justify-content: center;
			flex-wrap: wrap;
		}

		.control-row {
			flex-direction: column;
			align-items: flex-start;
			gap: 0.35rem;
		}

		.slider-group {
			min-width: 100%;
		}

		.num-input,
		.text-input {
			width: 100%;
		}
	}
</style>
