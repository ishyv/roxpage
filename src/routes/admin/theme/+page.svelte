<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import AdminAuth from '$lib/comp/admin/AdminAuth.svelte';
	import GlossLabel from '$lib/comp/admin/GlossLabel.svelte';
	import { authHeaders, handleAuthFailure as _handleAuthFailure, parseApiError } from '$lib/admin/auth-helpers';
	import { toast } from '$lib/comp/ui/Toast.svelte';
	import {
		TOKEN_GROUPS,
		ALLOWED_TOKENS,
		sanitizeThemeTokens,
		isValidCssColor,
		type ThemeTokens
	} from '$lib/theme/token-registry';
	import { applyThemeTokens, clearThemeTokens, createThemeChannel } from '$lib/theme/theme-runtime';

	let adminAuth: AdminAuth;
	let authenticated = $state(false);
	let loading = $state(false);
	let saving = $state(false);
	let error = $state<string | null>(null);
	let lastSavedAt = $state<string | null>(null);

	let savedTokens = $state<ThemeTokens>({});
	let draftTokens = $state<ThemeTokens>({});
	let baselineTokens = $state<ThemeTokens>({});
	let appliedTokens: ThemeTokens = {};

	let savedDisplayTokens = $state<ThemeTokens>({});
	let draftDisplayTokens = $state<ThemeTokens>({});
	let collapsedGroups = $state<Record<string, boolean>>({});
	let resolverEl: HTMLElement | null = null;

	let themeChannel: ReturnType<typeof createThemeChannel> | null = null;
	let applyTimer: ReturnType<typeof setTimeout> | null = null;

	const hasUnsavedChanges = $derived(!areTokensEqual(savedTokens, draftTokens));

	const presets = [
		{
			id: 'default',
			name: 'Default',
			description: 'Clear overrides and use base styling',
			tokens: null
		},
		{
			id: 'warm',
			name: 'Warm Desk',
			description: 'A cozy, amber-leaning notebook glow',
			tokens: {
				'--color-paper': '#fbf4ea',
				'--color-paper-warm': '#f8efe4',
				'--color-paper-edge': '#f1e4d6',
				'--color-paper-dark': '#e6d7c7',
				'--color-ink': '#2a1f1b',
				'--color-ink-soft': '#3f2f2a',
				'--color-ink-muted': '#6e5b54',
				'--color-border': '#e1d3c4',
				'--color-border-soft': '#f1e6da',
				'--color-accent-coral': '#e28b6e',
				'--color-accent-lavender': '#b197c6',
				'--color-focus': '#a7c8ff',
				'--color-success': '#9dddb1',
				'--color-error': '#f2a3a3',
				'--color-text-on-paper': '#2b201b',
				'--color-text-on-dark': '#f7f1e8'
			} satisfies ThemeTokens
		},
		{
			id: 'night',
			name: 'Night',
			description: 'Dark theme with soft accents. Doesn\'t really works properly',
			tokens: {
				'--color-paper': '#14161b',
				'--color-paper-warm': '#1a1c22',
				'--color-paper-edge': '#20242c',
				'--color-paper-dark': '#0f1116',
				'--color-ink': '#e7e5e4',
				'--color-ink-soft': '#cbd0d6',
				'--color-ink-muted': '#9aa3ad',
				'--color-border': '#2e3440',
				'--color-border-soft': '#252a34',
				'--color-accent-coral': '#f08a7e',
				'--color-accent-lavender': '#b7a0f0',
				'--color-focus': '#93c5fd',
				'--color-success': '#7edfb0',
				'--color-error': '#f59f9f',
				'--color-text-on-paper': '#f5f1ea',
				'--color-text-on-dark': '#f5f1ea'
			} satisfies ThemeTokens
		},
		{
			id: 'catpucchin',
			name: 'Catpucchin',
			description: 'Cafe crema, caramel ink, soft mocha edges; Nerd community favorite',
			tokens: {
				'--color-paper': '#fbf2e6',
				'--color-paper-warm': '#f6eadb',
				'--color-paper-edge': '#efe0cf',
				'--color-paper-dark': '#e6d2be',
				'--color-ink': '#3b2a24',
				'--color-ink-soft': '#4b3730',
				'--color-ink-muted': '#7a645b',
				'--color-border': '#e1cdbc',
				'--color-border-soft': '#f0e2d4',
				'--color-accent-coral': '#d88b73',
				'--color-accent-lavender': '#b7a3c5',
				'--color-focus': '#a9c7ff',
				'--color-success': '#9fd9b2',
				'--color-error': '#f0a2a2',
				'--color-text-on-paper': '#2b1e1a',
				'--color-text-on-dark': '#f7f0e7',
				'--color-note-bg': '#f7e7c6',
				'--color-note-bg-strong': '#f1ddb7',
				'--color-note-bg-hover': '#fbeed4',
				'--color-note-bg-hover-strong': '#f5e4c1',
				'--color-note-border': '#dfc896',
				'--color-note-text': '#7a5f3a',
				'--color-note-focus': '#e2b96b'
			} satisfies ThemeTokens
		},
		{
			id: 'tokyo-manga',
			name: 'Tokyo Manga',
			description: 'Cool paper, inked outlines, neon accents; Tokyo and manga were used as buzzwords here',
			tokens: {
				'--color-paper': '#f5f7fb',
				'--color-paper-warm': '#eef2f8',
				'--color-paper-edge': '#e6ecf5',
				'--color-paper-dark': '#dde5f1',
				'--color-ink': '#1c1f2a',
				'--color-ink-soft': '#2c3140',
				'--color-ink-muted': '#5c6475',
				'--color-border': '#d2d9e6',
				'--color-border-soft': '#e8edf6',
				'--color-accent-coral': '#ff7d8b',
				'--color-accent-lavender': '#7f8dff',
				'--color-focus': '#7aa6ff',
				'--color-success': '#86d7b7',
				'--color-error': '#f29aa4',
				'--color-text-on-paper': '#1a1e28',
				'--color-text-on-dark': '#f5f6fb',
				'--color-note-bg': '#f6eac2',
				'--color-note-bg-strong': '#f0dfab',
				'--color-note-bg-hover': '#fbf1d2',
				'--color-note-bg-hover-strong': '#f5e6bc',
				'--color-note-border': '#d9c996',
				'--color-note-text': '#75633c',
				'--color-note-focus': '#e2c064'
			} satisfies ThemeTokens
		},
		{
			id: 'cute-cozy',
			name: 'Cute and Cozy',
			description: 'Soft blush paper and gentle lavender ink. Made me want to make page have a campfire background',
			tokens: {
				'--color-paper': '#fff3f6',
				'--color-paper-warm': '#fcecef',
				'--color-paper-edge': '#f7e2e7',
				'--color-paper-dark': '#f0d6dd',
				'--color-ink': '#3b2a33',
				'--color-ink-soft': '#4a3641',
				'--color-ink-muted': '#7a616f',
				'--color-border': '#ead3da',
				'--color-border-soft': '#f5e6ec',
				'--color-accent-coral': '#f28ba1',
				'--color-accent-lavender': '#b9a6e5',
				'--color-focus': '#a7c2ff',
				'--color-success': '#a6dcb7',
				'--color-error': '#f2a0b4',
				'--color-text-on-paper': '#2c1e25',
				'--color-text-on-dark': '#fdf6f9',
				'--color-note-bg': '#fde7c8',
				'--color-note-bg-strong': '#f7dab2',
				'--color-note-bg-hover': '#fff0d9',
				'--color-note-bg-hover-strong': '#fbe3bd',
				'--color-note-border': '#e6c79a',
				'--color-note-text': '#7a5f3a',
				'--color-note-focus': '#e1b66a'
			} satisfies ThemeTokens
		},
		{
			id: 'mint-study',
			name: 'Mint Study',
			description: 'Cool mint paper with graphite ink. If for some reason all themes above don\'t suck enough here you have one more',
			tokens: {
				'--color-paper': '#f3fbf8',
				'--color-paper-warm': '#edf7f2',
				'--color-paper-edge': '#e2efe9',
				'--color-paper-dark': '#d7e6df',
				'--color-ink': '#1f2a28',
				'--color-ink-soft': '#2f3b38',
				'--color-ink-muted': '#5e6f6a',
				'--color-border': '#cfddd6',
				'--color-border-soft': '#e7f1ed',
				'--color-accent-coral': '#e0827b',
				'--color-accent-lavender': '#9fb1d8',
				'--color-focus': '#9fc7ff',
				'--color-success': '#8fd2b3',
				'--color-error': '#f1a1a1',
				'--color-text-on-paper': '#1a2422',
				'--color-text-on-dark': '#f2faf7',
				'--color-note-bg': '#f6eac2',
				'--color-note-bg-strong': '#efdfaa',
				'--color-note-bg-hover': '#fbf1d2',
				'--color-note-bg-hover-strong': '#f4e5bb',
				'--color-note-border': '#d8c992',
				'--color-note-text': '#735f39',
				'--color-note-focus': '#dec164'
			} satisfies ThemeTokens
		}
	] as const;

	onMount(() => {
		themeChannel = createThemeChannel();
		refreshBaselineFromComputed();

		return () => {
			if (applyTimer) {
				clearTimeout(applyTimer);
			}
		};
	});

	onDestroy(() => {
		if (applyTimer) {
			clearTimeout(applyTimer);
		}
	});

	async function handleAuthFailure(res: Response): Promise<boolean> {
		return _handleAuthFailure(res, adminAuth);
	}

	function areTokensEqual(a: ThemeTokens, b: ThemeTokens): boolean {
		const aKeys = Object.keys(a);
		const bKeys = Object.keys(b);
		if (aKeys.length !== bKeys.length) return false;
		for (const key of aKeys) {
			if (a[key] !== b[key]) return false;
		}
		return true;
	}

	function formatTokenLabel(key: string): string {
		return key
			.replace('--color-', '')
			.split('-')
			.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
			.join(' ');
	}

	function formatTimestamp(value: string | null): string {
		if (!value) return 'Never saved';
		return new Date(value).toLocaleString();
	}

	function parseRgb(value: string) {
		let match = value.match(
			/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i
		);
		if (!match) {
			match = value.match(
				/rgba?\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)/i
			);
		}
		if (!match) return null;
		const r = Number(match[1]);
		const g = Number(match[2]);
		const b = Number(match[3]);
		const a = match[4] !== undefined ? Number(match[4]) : undefined;
		if ([r, g, b].some((channel) => Number.isNaN(channel))) return null;
		return { r, g, b, a };
	}

	function toHex(value: string): string | null {
		const trimmed = value.trim();
		if (trimmed.startsWith('#')) {
			if (trimmed.length === 4) {
				return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
			}
			if (trimmed.length >= 7) {
				return trimmed.slice(0, 7);
			}
		}
		const parsed = parseRgb(trimmed);
		if (!parsed) return null;
		const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
		return `#${clamp(parsed.r).toString(16).padStart(2, '0')}${clamp(parsed.g).toString(16).padStart(2, '0')}${clamp(parsed.b).toString(16).padStart(2, '0')}`;
	}

	function resolveToHex(value: string): string | null {
		const hex = toHex(value);
		if (hex) return hex;
		if (!resolverEl) return null;
		try {
			resolverEl.style.color = '';
			resolverEl.style.color = value;
			if (!resolverEl.style.color) return null;
			const computed = getComputedStyle(resolverEl).color;
			return toHex(computed);
		} catch {
			return null;
		}
	}

	function normalizeColorValue(value: string): string {
		const trimmed = value.trim();
		const hex = toHex(trimmed);
		return hex ?? trimmed;
	}

	function readComputedTokens(): ThemeTokens {
		if (typeof window === 'undefined') return {};
		const style = getComputedStyle(document.documentElement);
		const tokens: ThemeTokens = {};
		for (const key of ALLOWED_TOKENS) {
			const value = style.getPropertyValue(key).trim();
			if (!value) continue;
			tokens[key] = normalizeColorValue(value);
		}
		return tokens;
	}

	function refreshBaselineFromComputed() {
		baselineTokens = readComputedTokens();
	}

	function getDisplayValue(key: string): string {
		return draftTokens[key] ?? baselineTokens[key] ?? '';
	}

	function getTextInputValue(key: string): string {
		return draftDisplayTokens[key] ?? draftTokens[key] ?? baselineTokens[key] ?? '';
	}

	function getColorInputValue(key: string): string {
		const value = getDisplayValue(key);
		return resolveToHex(value) ?? '#000000';
	}

	function updateToken(key: string, value: string) {
		const trimmed = value.trim();
		const next = { ...draftTokens };
		const nextDisplay = { ...draftDisplayTokens };

		if (!trimmed) {
			delete next[key];
			delete nextDisplay[key];
		} else {
			next[key] = trimmed;
			nextDisplay[key] = trimmed;
		}

		draftTokens = next;
		draftDisplayTokens = nextDisplay;
		scheduleApply();
	}

	function scheduleApply() {
		if (!authenticated) return;
		if (applyTimer) clearTimeout(applyTimer);
		applyTimer = setTimeout(() => {
			const sanitized = sanitizeThemeTokens(draftTokens);
			const keysToClear = Object.keys(appliedTokens).filter((key) => !sanitized[key]);
			if (keysToClear.length > 0) {
				clearThemeTokens(keysToClear);
			}
			applyThemeTokens(sanitized);
			themeChannel?.broadcast(sanitized);
			appliedTokens = sanitized;
		}, 120);
	}

	async function loadTheme(): Promise<boolean> {
		loading = true;
		error = null;
		let success = false;
		try {
			const res = await fetch('/api/admin/theme', { headers: authHeaders() });
			if (await handleAuthFailure(res)) return false;
			if (!res.ok) throw new Error(parseApiError(await res.json(), 'Failed to load theme'));
			const data = await res.json();
			const tokens = sanitizeThemeTokens(data.tokens ?? {});
			const displayTokens = data.displayTokens ?? {};
			savedTokens = tokens;
			draftTokens = { ...tokens };
			savedDisplayTokens = displayTokens;
			draftDisplayTokens = { ...displayTokens };
			lastSavedAt = data.updatedAt ?? null;
			applyThemeTokens(tokens);
			themeChannel?.broadcast(tokens);
			appliedTokens = tokens;
			refreshBaselineFromComputed();
			success = true;
		} catch (e: any) {
			error = e.message || 'Failed to load theme';
			refreshBaselineFromComputed();
		} finally {
			loading = false;
		}
		return success;
	}

	async function saveTheme() {
		if (!authenticated) return;
		saving = true;
		error = null;
		try {
			const tokens = sanitizeThemeTokens(draftTokens);
			const displayTokens = { ...draftDisplayTokens };
			const res = await fetch('/api/admin/theme', {
				method: 'PUT',
				headers: authHeaders(),
				body: JSON.stringify({ tokens, displayTokens })
			});
			if (await handleAuthFailure(res)) return;
			if (!res.ok) throw new Error(parseApiError(await res.json(), 'Save failed'));
			const data = await res.json();
			savedTokens = sanitizeThemeTokens(data.tokens ?? tokens);
			draftTokens = { ...savedTokens };
			savedDisplayTokens = data.displayTokens ?? displayTokens;
			draftDisplayTokens = { ...savedDisplayTokens };
			lastSavedAt = data.updatedAt ?? new Date().toISOString();
			toast.success('Theme saved');
		} catch (e: any) {
			toast.error('Save failed');
			error = e.message || 'Save failed';
		} finally {
			saving = false;
		}
	}

	async function revertTheme() {
		if (!authenticated) return;
		const ok = await loadTheme();
		if (ok) {
			toast.info('Reverted to saved theme');
		} else {
			toast.error('Revert failed');
		}
	}

	function applyPreset(preset: (typeof presets)[number]) {
		if (!authenticated) return;
		if (preset.tokens === null) {
			draftTokens = {};
			draftDisplayTokens = {};
			clearThemeTokens(Object.keys(appliedTokens));
			appliedTokens = {};
			themeChannel?.broadcast({});
			refreshBaselineFromComputed();
			return;
		}
		const tokens = sanitizeThemeTokens(preset.tokens);
		draftTokens = { ...tokens };
		draftDisplayTokens = { ...tokens };
		applyThemeTokens(tokens);
		themeChannel?.broadcast(tokens);
		appliedTokens = tokens;
		refreshBaselineFromComputed();
	}

	function toggleGroup(name: string) {
		collapsedGroups = { ...collapsedGroups, [name]: !collapsedGroups[name] };
	}

	function resetToken(key: string) {
		const next = { ...draftTokens };
		const nextDisplay = { ...draftDisplayTokens };
		delete next[key];
		delete nextDisplay[key];
		draftTokens = next;
		draftDisplayTokens = nextDisplay;
		scheduleApply();
	}

	function handleConnect() {
		authenticated = true;
		loadTheme();
	}

	function handleDisconnect() {
		authenticated = false;
		loading = false;
		saving = false;
		error = null;
		savedTokens = {};
		draftTokens = {};
		savedDisplayTokens = {};
		draftDisplayTokens = {};
		lastSavedAt = null;
	}
</script>

<div bind:this={resolverEl} class="color-resolver"></div>

<div class="admin-page">
	<header class="page-header paper-surface depth-2">
		<h1 class="font-serif">
			<GlossLabel primary="Theme Atelier" gloss="Palette Editor" className="font-serif" />
		</h1>
		<p class="header-subtitle font-sans">Semantic Token Swaps • Live Preview</p>
	</header>

	<AdminAuth bind:this={adminAuth} onConnect={handleConnect} onDisconnect={handleDisconnect}>
		{#snippet children()}
			{#if error}
				<div class="error-banner">{error}</div>
			{/if}

			<div class="content-grid">
				<aside class="preset-panel paper-surface depth-1">
					<h2 class="panel-title font-serif">Presets</h2>
					<div class="preset-list">
						{#each presets as preset}
							<button
								class="preset-card"
								onclick={() => applyPreset(preset)}
								disabled={loading}
							>
								<span class="preset-name">{preset.name}</span>
								<span class="preset-desc">{preset.description}</span>
								{#if preset.tokens}
									<div class="preset-dots">
										{#each ['--color-paper', '--color-ink', '--color-accent-coral', '--color-accent-lavender', '--color-border'] as dotKey}
											{#if (preset.tokens as Record<string, string>)[dotKey]}
												<span
													class="preset-dot"
													style="background:{(preset.tokens as Record<string, string>)[dotKey]}"
												></span>
											{/if}
										{/each}
									</div>
								{/if}
							</button>
						{/each}
					</div>
				</aside>

				<main class="editor-panel paper-surface depth-1">
					<div class="panel-header">
						<h2 class="panel-title font-serif">Token Editor</h2>
						<span class="panel-meta">{loading ? 'Loading…' : 'Live preview on edit'}</span>
					</div>

					{#each TOKEN_GROUPS as group}
						<section class="token-group">
							<button
								class="group-header"
								onclick={() => toggleGroup(group.name)}
								type="button"
							>
								<div class="group-header-left">
									<span
										class="group-chevron"
										class:collapsed={collapsedGroups[group.name]}>▾</span
									>
									<div>
										<h3 class="group-title">{group.name}</h3>
										<p class="group-desc">{group.description}</p>
									</div>
								</div>
								<div class="group-dots">
									{#each group.keys.slice(0, 6) as dotKey}
										{@const dotVal = getDisplayValue(dotKey)}
										{#if dotVal && isValidCssColor(dotVal)}
											<span class="group-dot" style="background:{dotVal}"></span>
										{/if}
									{/each}
								</div>
							</button>

							{#if !collapsedGroups[group.name]}
								<div class="token-list">
									{#each group.keys as key}
										{@const displayValue = getDisplayValue(key)}
										{@const isOverridden = key in draftTokens}
										{@const isValid = !displayValue || isValidCssColor(displayValue)}
										<div
											class="token-row"
											class:token-invalid={!isValid}
											class:token-overridden={isOverridden}
										>
											<div class="token-swatch-col">
												<div class="swatch-wrap">
													<div
														class="swatch"
														style={`background:${isValid && displayValue ? displayValue : 'transparent'};`}
													></div>
												</div>
												<input
													type="color"
													class="color-input"
													value={getColorInputValue(key)}
													oninput={(e) =>
														updateToken(
															key,
															(e.currentTarget as HTMLInputElement).value
														)}
													title="Pick a color"
												/>
											</div>
											<div class="token-info">
												<div class="token-label">
													<span class="token-name"
														>{formatTokenLabel(key)}</span
													>
													<code class="token-key">{key}</code>
												</div>
												<div class="token-input-row">
													<input
														type="text"
														class="text-input"
														value={getTextInputValue(key)}
														oninput={(e) =>
															updateToken(
																key,
																(e.currentTarget as HTMLInputElement)
																	.value
															)}
														placeholder="e.g. #ff6347, salmon, rgb(255,99,71)"
													/>
													{#if isOverridden}
														<button
															class="btn-reset"
															onclick={() => resetToken(key)}
															title="Reset to default"
															type="button">×</button
														>
													{/if}
												</div>
												{#if !isValid}
													<span class="token-warning">Invalid color</span>
												{/if}
											</div>
										</div>
									{/each}
								</div>
							{/if}
						</section>
					{/each}
				</main>
			</div>

			<div class="action-bar paper-surface depth-2">
				<div class="action-bar-left">
					<span class={`status-pill ${hasUnsavedChanges ? 'dirty' : 'clean'}`}>
						{hasUnsavedChanges ? 'Unsaved changes' : 'Up to date'}
					</span>
					<span class="last-saved">{formatTimestamp(lastSavedAt)}</span>
				</div>
				<div class="action-bar-right">
					<button class="btn-ghost" onclick={revertTheme} disabled={loading} type="button">
						Revert
					</button>
					<button
						class="btn-primary"
						onclick={saveTheme}
						disabled={saving || loading || !hasUnsavedChanges}
						type="button"
					>
						{saving ? 'Saving…' : 'Save Theme'}
					</button>
				</div>
			</div>
		{/snippet}
	</AdminAuth>
</div>

<style>
	.color-resolver {
		display: none;
		position: absolute;
		pointer-events: none;
	}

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

	.content-grid {
		display: grid;
		grid-template-columns: 260px minmax(0, 1fr);
		gap: 1.5rem;
		align-items: start;
	}

	@media (max-width: 900px) {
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

	.panel-meta {
		font-size: 0.65rem;
		color: var(--color-ink-muted);
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}

	.preset-panel,
	.editor-panel {
		padding: 1.25rem;
	}

	.preset-panel {
		position: sticky;
		top: 4rem;
	}

	.preset-list {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.preset-card {
		text-align: left;
		padding: 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-soft);
		background: var(--color-paper);
		cursor: pointer;
		transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
	}

	.preset-card:hover:not(:disabled) {
		transform: translateY(-1px);
		box-shadow: var(--shadow-page-hover);
		border-color: var(--color-accent-coral);
	}

	.preset-name {
		display: block;
		font-weight: 600;
		font-size: 0.85rem;
		color: var(--color-ink);
		margin-bottom: 0.2rem;
	}

	.preset-desc {
		display: block;
		font-size: 0.65rem;
		color: var(--color-ink-muted);
		line-height: 1.3;
	}

	.preset-dots {
		display: flex;
		gap: 0.35rem;
		margin-top: 0.5rem;
	}

	.preset-dot {
		width: 16px;
		height: 16px;
		border-radius: 50%;
		border: 1px solid var(--color-border);
		flex-shrink: 0;
	}

	.preset-card:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.editor-panel {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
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

	.token-group {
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

	.group-dots {
		display: flex;
		gap: 0.25rem;
		flex-shrink: 0;
	}

	.group-dot {
		width: 14px;
		height: 14px;
		border-radius: 50%;
		border: 1px solid color-mix(in oklab, var(--color-border) 60%, transparent);
	}

	.token-list {
		display: flex;
		flex-direction: column;
		padding: 0.5rem;
		gap: 0.5rem;
	}

	.token-row {
		display: flex;
		gap: 0.75rem;
		align-items: flex-start;
		padding: 0.75rem;
		border: 1px solid var(--color-border-soft);
		border-radius: var(--radius-soft);
		background: var(--color-paper);
		transition: border-color 0.15s ease, box-shadow 0.15s ease;
	}

	.token-row:hover {
		border-color: var(--color-border);
	}

	.token-row.token-invalid {
		border-color: var(--color-error);
	}

	.token-row.token-overridden {
		border-left: 3px solid var(--color-accent-lavender);
	}

	.token-swatch-col {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.35rem;
		flex-shrink: 0;
	}

	.swatch-wrap {
		width: 40px;
		height: 40px;
		border-radius: 8px;
		border: 1px solid var(--color-border);
		overflow: hidden;
		background-image:
			linear-gradient(45deg, #e0e0e0 25%, transparent 25%),
			linear-gradient(-45deg, #e0e0e0 25%, transparent 25%),
			linear-gradient(45deg, transparent 75%, #e0e0e0 75%),
			linear-gradient(-45deg, transparent 75%, #e0e0e0 75%);
		background-size: 10px 10px;
		background-position: 0 0, 0 5px, 5px -5px, -5px 0;
	}

	.swatch {
		width: 100%;
		height: 100%;
		border-radius: 7px;
	}

	.color-input {
		width: 40px;
		height: 24px;
		padding: 1px;
		border: 1px solid var(--color-border);
		border-radius: 4px;
		background: var(--color-paper);
		cursor: pointer;
	}

	.color-input::-webkit-color-swatch-wrapper {
		padding: 1px;
	}

	.color-input::-webkit-color-swatch {
		border: none;
		border-radius: 2px;
	}

	.token-info {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.token-label {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.token-name {
		font-weight: 600;
		color: var(--color-ink);
		font-size: 0.85rem;
	}

	.token-key {
		font-size: 0.6rem;
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono',
			'Courier New', monospace;
		color: var(--color-ink-muted);
		background: var(--color-paper-edge);
		padding: 0.1rem 0.35rem;
		border-radius: 3px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		max-width: 100%;
	}

	.token-input-row {
		display: flex;
		gap: 0.35rem;
		align-items: center;
	}

	.text-input {
		flex: 1;
		min-width: 0;
		padding: 0.45rem 0.6rem;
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

	.text-input:focus {
		outline: none;
		border-color: var(--color-accent-coral);
		box-shadow: 0 0 0 2px color-mix(in oklab, var(--color-accent-coral) 20%, transparent);
	}

	.btn-reset {
		width: 28px;
		height: 28px;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--color-border);
		border-radius: 4px;
		background: var(--color-paper);
		color: var(--color-ink-muted);
		cursor: pointer;
		font-size: 0.85rem;
		flex-shrink: 0;
		transition: all 0.15s ease;
	}

	.btn-reset:hover {
		border-color: var(--color-error);
		color: var(--color-error);
		background: color-mix(in oklab, var(--color-error) 8%, var(--color-paper));
	}

	.token-warning {
		font-size: 0.6rem;
		color: var(--color-error);
		text-transform: uppercase;
		letter-spacing: 0.08em;
		font-weight: 600;
	}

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
	}

	.status-pill.clean {
		color: var(--color-ink-muted);
		background: var(--color-paper-edge);
	}

	.status-pill.dirty {
		color: var(--color-text-on-dark);
		background: var(--color-accent-coral);
		border-color: var(--color-accent-coral);
	}

	.last-saved {
		font-size: 0.65rem;
		color: var(--color-ink-muted);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		min-width: 0;
	}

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

	.error-banner {
		padding: 0.75rem 1rem;
		border: 1px solid var(--color-error);
		background: color-mix(in oklab, var(--color-error) 15%, transparent);
		color: var(--color-ink);
		border-radius: 4px;
		font-size: 0.8rem;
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

		.token-row {
			flex-direction: column;
		}

		.token-swatch-col {
			flex-direction: row;
		}

		.token-label {
			flex-direction: column;
			gap: 0.2rem;
		}

		.token-input-row {
			flex-wrap: wrap;
		}
	}
</style>
