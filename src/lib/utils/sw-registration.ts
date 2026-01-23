// src/lib/utils/sw-registration.ts
import { browser } from '$app/environment';
import { dev } from '$app/environment';

export async function registerServiceWorker(): Promise<void> {
	if (!browser) return;
	if (dev) return; // Only register in production
	if (!('serviceWorker' in navigator)) return;

	try {
		const registration = await navigator.serviceWorker.register('/service-worker.js', {
			scope: '/'
		});

		// Check for updates
		registration.addEventListener('updatefound', () => {
			const newWorker = registration.installing;
			if (!newWorker) return;

			newWorker.addEventListener('statechange', () => {
				if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
					// New version available
					dispatchEvent(new CustomEvent('sw-update-available'));
				}
			});
		});

		console.log('[SW] Registered successfully');
	} catch (error) {
		console.error('[SW] Registration failed:', error);
	}
}
