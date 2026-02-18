<script lang="ts">
	import AdminAuth from '$lib/comp/admin/AdminAuth.svelte';
	import GlossLabel from '$lib/comp/admin/GlossLabel.svelte';
	import { authHeaders, handleAuthFailure as _handleAuthFailure, parseApiError } from '$lib/admin/auth-helpers';
	import {
		SITE_TIMEZONE_FALLBACK,
		isValidIanaTimezone,
		loadSiteTimezone,
		persistSiteTimezone,
		setSiteTimezone,
		siteTimezone
	} from '$lib/constants';

	interface Announcement {
		id: string;
		title: string;
		body: string;
		ctaLabel?: string;
		ctaUrl?: string;
		enabled: boolean;
		startUtc: string;
		endUtc: string;
		createdAt: string;
		updatedAt: string;
	}

	interface ValidationError {
		field: string;
		message: string;
	}

	let adminAuth: AdminAuth;
	let authenticated = $state(false);
	let announcements = $state<Announcement[]>([]);
	let loading = $state(false);
	let error = $state('');
	let successMsg = $state('');
	let timezoneInput = $state(SITE_TIMEZONE_FALLBACK);
	let timezoneSaving = $state(false);
	let timezoneError = $state('');

	// Form state
	let showForm = $state(false);
	let editingId = $state<string | null>(null);
	let formTitle = $state('');
	let formBody = $state('');
	let formCtaLabel = $state('');
	let formCtaUrl = $state('');
	let formEnabled = $state(true);
	let formStart = $state('');
	let formEnd = $state('');
	let formErrors = $state<Record<string, string>>({});

	async function handleAuthFailure(res: Response): Promise<boolean> {
		return _handleAuthFailure(res, adminAuth);
	}

	// ─── Timezone helpers ────────────────────────────────────────────
	// Convert a UTC ISO string to a local datetime-local input value in siteTimezone.
	function utcToLocal(utcIso: string): string {
		if (!utcIso) return '';
		try {
			const d = new Date(utcIso);
			const parts = new Intl.DateTimeFormat('sv-SE', {
				timeZone: $siteTimezone,
				year: 'numeric',
				month: '2-digit',
				day: '2-digit',
				hour: '2-digit',
				minute: '2-digit',
				hour12: false
			}).formatToParts(d);

			const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
			return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
		} catch {
			return '';
		}
	}

	// Convert a datetime-local input value (in siteTimezone) to a UTC ISO string.
	function localToUtc(localStr: string): string {
		if (!localStr) return '';
		try {
			const [datePart, timePart] = localStr.split('T');
			const [year, month, day] = datePart.split('-').map(Number);
			const [hour, minute] = timePart.split(':').map(Number);

			const tempDate = new Date(Date.UTC(year, month - 1, day, hour, minute));
			const formatter = new Intl.DateTimeFormat('en-US', {
				timeZone: $siteTimezone,
				year: 'numeric',
				month: '2-digit',
				day: '2-digit',
				hour: '2-digit',
				minute: '2-digit',
				second: '2-digit',
				hour12: false
			});

			const targetLocal = `${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}/${year}, ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`;

			for (let offsetHours = -14; offsetHours <= 14; offsetHours++) {
				const candidateUtc = new Date(
					Date.UTC(year, month - 1, day, hour - offsetHours, minute)
				);
				const formatted = formatter.format(candidateUtc);
				if (formatted === targetLocal) {
					return candidateUtc.toISOString();
				}
			}

			return tempDate.toISOString();
		} catch {
			return '';
		}
	}

	function formatDisplayDate(utcIso: string): string {
		if (!utcIso) return '—';
		try {
			return new Intl.DateTimeFormat('en-US', {
				timeZone: $siteTimezone,
				dateStyle: 'medium',
				timeStyle: 'short'
			}).format(new Date(utcIso));
		} catch {
			return utcIso;
		}
	}

	// ─── CRUD ────────────────────────────────────────────────────────

	async function refreshTimezone() {
		timezoneError = '';
		try {
			const timezone = await loadSiteTimezone(fetch);
			timezoneInput = timezone;
		} catch (e: any) {
			timezoneError = e.message;
		}
	}

	async function saveSiteTimezone() {
		timezoneError = '';
		successMsg = '';
		const nextTimezone = timezoneInput.trim();
		if (!isValidIanaTimezone(nextTimezone)) {
			timezoneError = 'Enter a valid IANA timezone (e.g. America/New_York).';
			return;
		}

		timezoneSaving = true;
		try {
			const saved = await persistSiteTimezone(nextTimezone, fetch);
			if (!saved) throw new Error('Failed to save timezone');
			timezoneInput = saved;
			successMsg = 'Timezone updated';
			setTimeout(() => (successMsg = ''), 3000);
		} catch (e: any) {
			timezoneError = e.message;
		} finally {
			timezoneSaving = false;
		}
	}

	async function loadAnnouncements() {
		loading = true;
		error = '';
		try {
			const res = await fetch('/api/admin/announcements', { headers: authHeaders() });
			if (await handleAuthFailure(res)) return;
			if (!res.ok) throw new Error(parseApiError(await res.json(), 'Failed to load'));
			const data = await res.json();
			announcements = data.announcements;
		} catch (e: any) {
			error = e.message;
		} finally {
			loading = false;
		}
	}

	function resetForm() {
		editingId = null;
		formTitle = '';
		formBody = '';
		formCtaLabel = '';
		formCtaUrl = '';
		formEnabled = true;
		formStart = '';
		formEnd = '';
		formErrors = {};
		showForm = false;
	}

	function openCreateForm() {
		resetForm();
		showForm = true;
	}

	function openEditForm(a: Announcement) {
		editingId = a.id;
		formTitle = a.title;
		formBody = a.body;
		formCtaLabel = a.ctaLabel || '';
		formCtaUrl = a.ctaUrl || '';
		formEnabled = a.enabled;
		formStart = utcToLocal(a.startUtc);
		formEnd = utcToLocal(a.endUtc);
		formErrors = {};
		showForm = true;
	}

	function validateForm(): boolean {
		const errors: Record<string, string> = {};

		if (!formTitle.trim()) errors.title = 'Title is required';
		if (formTitle.trim().length > 200) errors.title = 'Title must be 200 characters or fewer';

		if (!formBody.trim()) errors.body = 'Body is required';
		if (formBody.trim().length > 2000) errors.body = 'Body must be 2000 characters or fewer';

		if (formCtaUrl.trim()) {
			try {
				new URL(formCtaUrl.trim());
			} catch {
				errors.ctaUrl = 'Must be a valid URL';
			}
		}

		if (!formStart) errors.start = 'Start datetime is required';
		if (!formEnd) errors.end = 'End datetime is required';

		if (formStart && formEnd) {
			const startUtc = localToUtc(formStart);
			const endUtc = localToUtc(formEnd);
			if (startUtc && endUtc && new Date(endUtc) <= new Date(startUtc)) {
				errors.end = 'End must be after start';
			}
		}

		formErrors = errors;
		return Object.keys(errors).length === 0;
	}

	async function saveAnnouncement() {
		if (!validateForm()) return;
		loading = true;
		error = '';
		successMsg = '';

		const payload = {
			title: formTitle.trim(),
			body: formBody.trim(),
			ctaLabel: formCtaLabel.trim() || undefined,
			ctaUrl: formCtaUrl.trim() || undefined,
			enabled: formEnabled,
			startUtc: localToUtc(formStart),
			endUtc: localToUtc(formEnd)
		};

		try {
			let res: Response;
			if (editingId) {
				res = await fetch(`/api/admin/announcements/${editingId}`, {
					method: 'PUT',
					headers: authHeaders(),
					body: JSON.stringify(payload)
				});
			} else {
				res = await fetch('/api/admin/announcements', {
					method: 'POST',
					headers: authHeaders(),
					body: JSON.stringify(payload)
				});
			}

			if (await handleAuthFailure(res)) return;

			if (!res.ok) {
				const data = await res.json();
				const details = data.details ?? data.error?.details;
				if (details) {
					const serverErrors: Record<string, string> = {};
					for (const err of data.details as ValidationError[]) {
						serverErrors[err.field] = err.message;
					}
					formErrors = serverErrors;
					return;
				}
				throw new Error(parseApiError(data, 'Failed to save'));
			}

			successMsg = editingId ? 'Announcement updated' : 'Announcement created';
			setTimeout(() => (successMsg = ''), 3000);
			resetForm();
			await loadAnnouncements();
		} catch (e: any) {
			error = e.message;
		} finally {
			loading = false;
		}
	}

	async function toggleEnabled(a: Announcement) {
		loading = true;
		try {
			const res = await fetch(`/api/admin/announcements/${a.id}`, {
				method: 'PUT',
				headers: authHeaders(),
				body: JSON.stringify({ enabled: !a.enabled })
			});
			if (await handleAuthFailure(res)) return;
			if (!res.ok) throw new Error(parseApiError(await res.json(), 'Failed to toggle'));
			await loadAnnouncements();
		} catch (e: any) {
			error = e.message;
		} finally {
			loading = false;
		}
	}

	async function deleteAnnouncement(a: Announcement) {
		if (!confirm(`Delete "${a.title}"? This cannot be undone.`)) return;
		loading = true;
		try {
			const res = await fetch(`/api/admin/announcements/${a.id}`, {
				method: 'DELETE',
				headers: authHeaders()
			});
			if (await handleAuthFailure(res)) return;
			if (!res.ok) throw new Error(parseApiError(await res.json(), 'Failed to delete'));
			successMsg = 'Announcement deleted';
			setTimeout(() => (successMsg = ''), 3000);
			await loadAnnouncements();
		} catch (e: any) {
			error = e.message;
		} finally {
			loading = false;
		}
	}

	function getStatus(a: Announcement): { label: string; class: string } {
		if (!a.enabled) return { label: 'Disabled', class: 'status-disabled' };
		const now = Date.now();
		const start = new Date(a.startUtc).getTime();
		const end = new Date(a.endUtc).getTime();
		if (now < start) return { label: 'Scheduled', class: 'status-scheduled' };
		if (now >= start && now < end) return { label: 'Active', class: 'status-active' };
		return { label: 'Expired', class: 'status-expired' };
	}

	function handleConnect() {
		authenticated = true;
		void refreshTimezone();
		void loadAnnouncements();
	}

	function handleDisconnect() {
		authenticated = false;
		announcements = [];
		error = '';
		timezoneError = '';
		setSiteTimezone(SITE_TIMEZONE_FALLBACK);
		timezoneInput = SITE_TIMEZONE_FALLBACK;
		resetForm();
	}
</script>

<div class="admin-page">
	<header class="page-header paper-surface depth-2">
		<div class="header-decoration left"></div>
		<div class="header-decoration right"></div>
		<h1 class="font-serif">
			<GlossLabel
				primary="Royal Decrees"
				gloss="Announcements"
				className="font-serif text-3xl"
			/>
		</h1>
		<div class="header-divider"></div>
		<p class="header-subtitle font-sans text-lg">
			Manage site announcements &middot; Times shown in {$siteTimezone}
		</p>
	</header>

	<AdminAuth bind:this={adminAuth} onConnect={handleConnect} onDisconnect={handleDisconnect}>
		{#snippet children()}
			{#if error}
				<div class="error-banner">{error}</div>
			{/if}
			{#if successMsg}
				<div class="success-banner">{successMsg}</div>
			{/if}

			<div class="toolbar">
				<div class="timezone-controls paper-surface depth-1">
					<label class="label-text font-sans" for="announcements-timezone">
						Admin Timezone (IANA)
					</label>
					<div class="timezone-controls-row">
						<input
							id="announcements-timezone"
							type="text"
							bind:value={timezoneInput}
							class="form-input timezone-input"
							placeholder="e.g. America/New_York"
							disabled={timezoneSaving}
						/>
						<button
							class="btn-secondary font-sans"
							onclick={saveSiteTimezone}
							disabled={timezoneSaving || loading}
						>
							{timezoneSaving ? 'Saving...' : 'Save timezone'}
						</button>
					</div>
					{#if timezoneError}
						<span class="field-error">{timezoneError}</span>
					{/if}
				</div>

				<button class="btn-primary font-sans" onclick={openCreateForm} disabled={loading}>
					+ New Announcement
				</button>
			</div>

			<!-- Form Modal -->
			{#if showForm}
				<div class="form-card paper-surface depth-2">
					<h2 class="form-title font-serif">
						{editingId ? 'Edit Announcement' : 'New Announcement'}
					</h2>

					<div class="form-grid">
						<label class="form-label">
							<span class="label-text font-sans">Title *</span>
							<input
								type="text"
								bind:value={formTitle}
								class="form-input"
								class:input-error={formErrors.title}
								placeholder="Announcement title"
								maxlength={200}
							/>
							{#if formErrors.title}
								<span class="field-error">{formErrors.title}</span>
							{/if}
						</label>

						<label class="form-label form-label-full">
							<span class="label-text font-sans">Body *</span>
							<textarea
								bind:value={formBody}
								class="form-input form-textarea text-lg"
								class:input-error={formErrors.body}
								placeholder="Announcement body text"
								maxlength={2000}
								rows={4}
							></textarea>
							{#if formErrors.body}
								<span class="field-error">{formErrors.body}</span>
							{/if}
						</label>

						<label class="form-label">
							<span class="label-text font-sans">CTA Label</span>
							<input
								type="text"
								bind:value={formCtaLabel}
								class="form-input"
								placeholder="e.g. Learn More"
								maxlength={100}
							/>
						</label>

						<label class="form-label">
							<span class="label-text font-sans">CTA URL</span>
							<input
								type="url"
								bind:value={formCtaUrl}
								class="form-input"
								class:input-error={formErrors.ctaUrl}
								placeholder="https://..."
							/>
							{#if formErrors.ctaUrl}
								<span class="field-error">{formErrors.ctaUrl}</span>
							{/if}
						</label>

						<label class="form-label">
							<span class="label-text font-sans">Start ({$siteTimezone}) *</span>
							<input
								type="datetime-local"
								bind:value={formStart}
								class="form-input"
								class:input-error={formErrors.start}
							/>
							{#if formErrors.start}
								<span class="field-error">{formErrors.start}</span>
							{/if}
						</label>

						<label class="form-label">
							<span class="label-text font-sans">End ({$siteTimezone}) *</span>
							<input
								type="datetime-local"
								bind:value={formEnd}
								class="form-input"
								class:input-error={formErrors.end || formErrors.endUtc}
							/>
							{#if formErrors.end}
								<span class="field-error">{formErrors.end}</span>
							{/if}
							{#if formErrors.endUtc}
								<span class="field-error">{formErrors.endUtc}</span>
							{/if}
						</label>

						<label class="form-label form-toggle-label">
							<input type="checkbox" bind:checked={formEnabled} class="form-checkbox" />
							<span class="label-text font-sans">Enabled</span>
						</label>
					</div>

					<div class="form-actions">
						<button class="btn-secondary font-sans" onclick={resetForm} disabled={loading}>
							Cancel
						</button>
						<button class="btn-primary font-sans" onclick={saveAnnouncement} disabled={loading}>
							{loading ? 'Saving...' : editingId ? 'Update' : 'Create'}
						</button>
					</div>
				</div>
			{/if}

			<!-- Announcements List -->
			{#if loading && announcements.length === 0}
				<p class="loading-text font-sans">Loading...</p>
			{:else if announcements.length === 0}
				<p class="empty-text font-sans">No announcements yet.</p>
			{:else}
				<div class="announcements-list">
					{#each announcements as a (a.id)}
						{@const status = getStatus(a)}
						<div class="announcement-card paper-surface depth-1">
							<div class="card-header">
								<div class="card-title-row">
									<h3 class="card-title font-serif">{a.title}</h3>
									<span class="status-badge {status.class} font-sans">
										{status.label}
									</span>
								</div>
								<p class="card-meta font-sans">
									{formatDisplayDate(a.startUtc)} &rarr; {formatDisplayDate(a.endUtc)}
								</p>
							</div>

							<p class="card-body">{a.body}</p>

							{#if a.ctaLabel || a.ctaUrl}
								<p class="card-cta font-sans">
									CTA: {a.ctaLabel || '—'}
									{#if a.ctaUrl}
										&middot; <a href={a.ctaUrl} target="_blank" rel="noopener">{a.ctaUrl}</a>
									{/if}
								</p>
							{/if}

							<div class="card-actions">
								<button
									class="btn-toggle font-sans"
									class:btn-toggle-off={a.enabled}
									onclick={() => toggleEnabled(a)}
									disabled={loading}
								>
									{a.enabled ? 'Disable' : 'Enable'}
								</button>
								<button
									class="btn-edit font-sans"
									onclick={() => openEditForm(a)}
									disabled={loading}
								>
									Edit
								</button>
								<button
									class="btn-delete font-sans"
									onclick={() => deleteAnnouncement(a)}
									disabled={loading}
								>
									Delete
								</button>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		{/snippet}
	</AdminAuth>
</div>

<style>
	.admin-page {
		max-width: 800px;
		margin: 0 auto;
		position: relative;
	}

	.page-header {
		text-align: center;
		padding: 1.25rem 1.5rem;
		margin-bottom: 1.5rem;
		overflow: hidden;
	}

	.page-header h1 {
		font-size: 1.25rem;
		margin: 0;
		color: var(--color-ink);
	}

	.header-divider {
		width: 60px;
		height: 1px;
		background: var(--color-border);
		margin: 0.5rem auto;
	}

	.header-subtitle {
		font-size: 0.7rem;
		color: var(--color-ink-muted);
		margin: 0;
	}

	.header-decoration {
		position: absolute;
		top: 0;
		width: 40px;
		height: 100%;
		opacity: 0.06;
	}

	.header-decoration.left {
		left: 0;
		background: linear-gradient(90deg, var(--color-decree-gold), transparent);
	}

	.header-decoration.right {
		right: 0;
		background: linear-gradient(-90deg, var(--color-decree-gold), transparent);
	}

	.error-banner {
		padding: 0.5rem 0.75rem;
		margin-bottom: 1rem;
		background: #fef2f2;
		border: 1px solid #fecaca;
		border-radius: 2px;
		color: #b91c1c;
		font-size: 0.75rem;
	}

	.success-banner {
		padding: 0.5rem 0.75rem;
		margin-bottom: 1rem;
		background: #f0fdf4;
		border: 1px solid #bbf7d0;
		border-radius: 2px;
		color: #166534;
		font-size: 0.75rem;
	}

	.toolbar {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		margin-bottom: 1rem;
	}

	.timezone-controls {
		padding: 0.75rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.timezone-controls-row {
		display: flex;
		gap: 0.5rem;
		align-items: center;
	}

	.timezone-input {
		flex: 1;
	}

	.btn-primary {
		padding: 0.5rem 1rem;
		font-size: 0.75rem;
		font-weight: 500;
		background: var(--color-ink);
		color: var(--color-paper);
		border: 1px solid var(--color-ink);
		border-radius: 3px;
		cursor: pointer;
		transition: all var(--transition-smooth);
	}

	.btn-primary:hover:not(:disabled) {
		background: var(--color-ink-soft);
	}

	.btn-primary:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.btn-secondary {
		padding: 0.5rem 1rem;
		font-size: 0.75rem;
		font-weight: 500;
		background: var(--color-paper);
		color: var(--color-ink);
		border: 1px solid var(--color-border);
		border-radius: 3px;
		cursor: pointer;
		transition: all var(--transition-smooth);
	}

	.btn-secondary:hover:not(:disabled) {
		background: var(--color-paper-dark);
	}

	/* Form */
	.form-card {
		padding: 1.25rem;
		margin-bottom: 1.5rem;
	}

	.form-title {
		font-size: 1rem;
		margin: 0 0 1rem;
		color: var(--color-ink);
	}

	.form-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
	}

	.form-label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.form-label-full {
		grid-column: 1 / -1;
	}

	.label-text {
		font-size: 0.7rem;
		font-weight: 500;
		color: var(--color-ink-muted);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	.form-input {
		padding: 0.5rem 0.625rem;
		font-size: 0.8rem;
		border: 1px solid var(--color-border);
		border-radius: 2px;
		background: var(--color-paper);
		font-family: var(--font-family-sans);
		color: var(--color-ink);
		transition: border-color var(--transition-smooth);
	}

	.form-input:focus {
		outline: none;
		border-color: var(--color-accent-lavender);
	}

	.form-textarea {
		resize: vertical;
		min-height: 80px;
		font-family: var(--font-family-serif);
		font-size: 1.1rem;
	}

	.input-error {
		border-color: #ef4444 !important;
	}

	.field-error {
		font-size: 0.65rem;
		color: #ef4444;
	}

	.form-toggle-label {
		flex-direction: row;
		align-items: center;
		gap: 0.5rem;
	}

	.form-checkbox {
		width: 1rem;
		height: 1rem;
		accent-color: var(--color-decree-gold);
	}

	.form-actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
		margin-top: 1rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--color-border-soft);
	}

	/* List */
	.loading-text,
	.empty-text {
		text-align: center;
		color: var(--color-ink-muted);
		font-size: 0.8rem;
		padding: 2rem 0;
	}

	.announcements-list {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.announcement-card {
		padding: 1rem;
	}

	/* Disable panel-surface hover lift for these cards */
	.announcement-card:hover {
		transform: none;
		box-shadow: var(--shadow-panel);
	}

	.card-header {
		margin-bottom: 0.5rem;
	}

	.card-title-row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.card-title {
		font-size: 0.95rem;
		margin: 0;
		color: var(--color-ink);
	}

	.status-badge {
		font-size: 0.6rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		padding: 0.15rem 0.5rem;
		border-radius: 99px;
		border: 1px solid;
	}

	.status-active {
		color: #166534;
		background: #f0fdf4;
		border-color: #bbf7d0;
	}

	.status-scheduled {
		color: #854d0e;
		background: #fefce8;
		border-color: #fef08a;
	}

	.status-expired {
		color: var(--color-ink-muted);
		background: var(--color-paper-dark);
		border-color: var(--color-border);
	}

	.status-disabled {
		color: #991b1b;
		background: #fef2f2;
		border-color: #fecaca;
	}

	.card-meta {
		font-size: 0.7rem;
		color: var(--color-ink-muted);
		margin: 0.25rem 0 0;
	}

	.card-body {
		font-family: var(--font-family-serif);
		font-size: 0.8rem;
		color: var(--color-ink-soft);
		line-height: 1.5;
		margin: 0 0 0.5rem;
	}

	.card-cta {
		font-size: 0.7rem;
		color: var(--color-ink-muted);
		margin: 0 0 0.5rem;
	}

	.card-cta a {
		color: var(--color-accent-lavender);
		word-break: break-all;
	}

	.card-actions {
		display: flex;
		gap: 0.375rem;
		padding-top: 0.5rem;
		border-top: 1px solid var(--color-border-soft);
	}

	.btn-toggle,
	.btn-edit,
	.btn-delete {
		padding: 0.3rem 0.625rem;
		font-size: 0.65rem;
		font-weight: 500;
		border-radius: 2px;
		cursor: pointer;
		border: 1px solid var(--color-border);
		background: var(--color-paper);
		color: var(--color-ink-muted);
		transition: all var(--transition-smooth);
	}

	.btn-toggle:hover,
	.btn-edit:hover {
		color: var(--color-ink);
		border-color: var(--color-ink-muted);
	}

	.btn-toggle-off {
		color: #b91c1c;
		border-color: #fecaca;
	}

	.btn-delete {
		color: #b91c1c;
		border-color: #fecaca;
	}

	.btn-delete:hover {
		background: #fef2f2;
		color: #991b1b;
	}

	@media (max-width: 640px) {
		.form-grid {
			grid-template-columns: 1fr;
		}

		.timezone-controls-row {
			flex-direction: column;
			align-items: stretch;
		}
	}
</style>
