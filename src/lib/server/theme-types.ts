import type { ThemeTokens } from '$lib/theme/token-registry';

export interface ThemeDoc {
	_id: 'active';
	tokens: ThemeTokens;
	displayTokens: ThemeTokens;
	updatedAt: string;
}
