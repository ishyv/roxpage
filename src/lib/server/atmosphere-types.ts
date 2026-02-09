import type { AtmosphereConfig } from '$lib/atmosphere/registry';

export interface AtmosphereDoc {
	_id: 'active';
	config: AtmosphereConfig;
	updatedAt: string;
}
