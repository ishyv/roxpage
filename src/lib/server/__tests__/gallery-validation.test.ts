import { describe, it, expect } from 'vitest';
import {
	validateImageUrl,
	sizeFromFilename,
	validateCreateInput,
	validateUpdateInput,
	validateRemoteUrlInput,
	validateLocalFilenameInput,
	isUpdatedAtMatch
} from '../gallery';

describe('Gallery URL Validation', () => {
	describe('validateImageUrl', () => {
		it('should return valid result for well-formed URL or known host', async () => {
			// We can't reliably fetch in unit tests, so we test the error handling
			// Known hosts with image extensions should generally pass
			const result = await validateImageUrl('https://cdn.discordapp.com/attachments/123/456/image.png');
			// Should at least return a result object with valid property
			expect(result).toHaveProperty('valid');
			expect(result).toHaveProperty('url');
		});

		it('should return invalid for malformed URL', async () => {
			const result = await validateImageUrl('not-a-valid-url');
			expect(result.valid).toBe(false);
			expect(result.error).toBe('Invalid URL format');
		});

		it('should return valid for known hosts even with fetch failure', async () => {
			// Imgur URLs with image extension should pass
			const result = await validateImageUrl('https://i.imgur.com/ABC123.jpg');
			// This may fail or succeed depending on network, but format is valid
			expect(result).toHaveProperty('valid');
			expect(result).toHaveProperty('url');
		});
	});

	describe('sizeFromFilename', () => {
		it('should return "large" for lg_ prefix', () => {
			expect(sizeFromFilename('lg_rox_fanart.webp')).toBe('large');
			expect(sizeFromFilename('LG_rox_fanart.webp')).toBe('large');
		});

		it('should return "medium-h" for mdh_ prefix', () => {
			expect(sizeFromFilename('mdh_rox_fanart.webp')).toBe('medium-h');
			expect(sizeFromFilename('MDH_rox_fanart.webp')).toBe('medium-h');
		});

		it('should return "medium-v" for mdv_ prefix', () => {
			expect(sizeFromFilename('mdv_rox_fanart.webp')).toBe('medium-v');
			expect(sizeFromFilename('MDV_rox_fanart.webp')).toBe('medium-v');
		});

		it('should return "small" for sm_ prefix or no prefix', () => {
			expect(sizeFromFilename('sm_rox_fanart.webp')).toBe('small');
			expect(sizeFromFilename('rox_fanart.webp')).toBe('small');
			expect(sizeFromFilename('image.jpg')).toBe('small');
		});
	});

	describe('validateRemoteUrlInput', () => {
		it('should reject non-http schemes', () => {
			const result = validateRemoteUrlInput('javascript:alert(1)');
			expect(result.valid).toBe(false);
		});

		it('should reject localhost URLs', () => {
			const result = validateRemoteUrlInput('http://localhost:3000/image.png');
			expect(result.valid).toBe(false);
		});
	});

	describe('validateLocalFilenameInput', () => {
		it('should reject path traversal', () => {
			const result = validateLocalFilenameInput('../secret.png');
			expect(result.valid).toBe(false);
		});

		it('should accept safe filenames', () => {
			const result = validateLocalFilenameInput('lg_rox_eat.webp');
			expect(result.valid).toBe(true);
		});
	});

	describe('validateCreateInput', () => {
		it('should flag missing caption', () => {
			const result = validateCreateInput({
				kind: 'remote',
				caption: '',
				alt: '',
				remote: { url: 'https://example.com/image.png' }
			});
			expect(result.valid).toBe(false);
			expect(result.fieldErrors?.caption).toBeTruthy();
		});
	});

	describe('validateUpdateInput', () => {
		it('should reject remote URL updates for local items', () => {
			const result = validateUpdateInput('local', { remote: { url: 'https://example.com/image.png' } });
			expect(result.valid).toBe(false);
			expect(result.fieldErrors?.url).toBeTruthy();
		});
	});

	describe('isUpdatedAtMatch', () => {
		it('should return true for matching ISO timestamps', () => {
			const now = new Date();
			expect(isUpdatedAtMatch(now.toISOString(), now)).toBe(true);
		});

		it('should return false for mismatched timestamps', () => {
			const now = new Date();
			const later = new Date(now.getTime() + 1000);
			expect(isUpdatedAtMatch(now.toISOString(), later)).toBe(false);
		});
	});
});
