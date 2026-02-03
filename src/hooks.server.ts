import type { Handle } from '@sveltejs/kit';
import { ensureIndexes } from '$lib/server/db';

let indexesEnsured = false;
let ensurePromise: Promise<void> | null = null;

async function ensureIndexesOnce(): Promise<void> {
	if (indexesEnsured) return;
	if (!ensurePromise) {
		ensurePromise = ensureIndexes()
			.then(() => {
				indexesEnsured = true;
			})
			.catch((error) => {
				console.error('Failed to ensure MongoDB indexes:', error);
			})
			.finally(() => {
				ensurePromise = null;
			});
	}
	await ensurePromise;
}

export const handle: Handle = async ({ event, resolve }) => {
	await ensureIndexesOnce();
	return resolve(event);
};
