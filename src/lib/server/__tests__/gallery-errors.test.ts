import { describe, it, expect, vi } from 'vitest';
import {
	GalleryError,
	ValidationError,
	NotFoundError,
	DuplicateError,
	DatabaseError,
	NetworkError,
	UrlValidationError,
	ConflictError,
	toErrorResponse,
	logError,
	withRetry
} from '../gallery-errors';

describe('Gallery Error Classes', () => {
	describe('GalleryError', () => {
		it('should create base error with message, code and status', () => {
			const error = new GalleryError('Test message', 'TEST_CODE', 400);
			expect(error.message).toBe('Test message');
			expect(error.code).toBe('TEST_CODE');
			expect(error.statusCode).toBe(400);
			expect(error.name).toBe('GalleryError');
		});

		it('should default statusCode to 500', () => {
			const error = new GalleryError('Test', 'CODE');
			expect(error.statusCode).toBe(500);
		});
	});

	describe('ValidationError', () => {
		it('should create error with VALIDATION_ERROR code', () => {
			const error = new ValidationError('Invalid input');
			expect(error.code).toBe('VALIDATION_ERROR');
			expect(error.statusCode).toBe(400);
			expect(error.message).toBe('Invalid input');
		});

		it('should accept user message', () => {
			const error = new ValidationError('Technical details', 'User friendly message');
			expect(error.userMessage).toBe('User friendly message');
		});
	});

	describe('NotFoundError', () => {
		it('should create error with item ID', () => {
			const error = new NotFoundError('item123');
			expect(error.code).toBe('NOT_FOUND');
			expect(error.message).toContain('item123');
			expect(error.statusCode).toBe(404);
		});
	});

	describe('DuplicateError', () => {
		it('should create error for duplicate field', () => {
			const error = new DuplicateError('filename', 'image.jpg');
			expect(error.code).toBe('DUPLICATE_ERROR');
			expect(error.message).toContain('image.jpg');
			expect(error.statusCode).toBe(409);
		});
	});

	describe('ConflictError', () => {
		it('should create conflict error with details', () => {
			const error = new ConflictError('Conflict occurred', { current: { id: '1' } });
			expect(error.code).toBe('CONFLICT');
			expect(error.statusCode).toBe(409);
			expect(error.details).toEqual({ current: { id: '1' } });
		});
	});

	describe('DatabaseError', () => {
		it('should create error with operation', () => {
			const error = new DatabaseError('insert document', new Error('Connection failed'));
			expect(error.code).toBe('DATABASE_ERROR');
			expect(error.message).toContain('insert document');
			expect(error.statusCode).toBe(500);
		});

		it('should handle null original error', () => {
			const error = new DatabaseError('fetch');
			expect(error.message).toContain('fetch');
		});
	});

	describe('NetworkError', () => {
		it('should create error with URL', () => {
			const error = new NetworkError('https://example.com/image.jpg', 'Timeout');
			expect(error.code).toBe('NETWORK_ERROR');
			expect(error.message).toContain('example.com');
			expect(error.statusCode).toBe(502);
		});
	});

	describe('UrlValidationError', () => {
		it('should create error with message', () => {
			const error = new UrlValidationError('Not an image');
			expect(error.code).toBe('URL_VALIDATION_ERROR');
			expect(error.message).toBe('Not an image');
			expect(error.statusCode).toBe(400);
		});
	});
});

describe('toErrorResponse', () => {
	it('should convert GalleryError to response', () => {
		const error = new ValidationError('Bad input');
		const response = toErrorResponse(error);
		
		expect(response.ok).toBe(false);
		expect(response.error.code).toBe('VALIDATION_ERROR');
		expect(response.error.message).toBe('Bad input');
		expect(response.error.statusCode).toBe(400);
	});

	it('should convert generic Error to unknown error', () => {
		const error = new Error('Something broke');
		const response = toErrorResponse(error);
		
		expect(response.ok).toBe(false);
		expect(response.error.code).toBe('UNKNOWN_ERROR');
		expect(response.error.statusCode).toBe(500);
	});

	it('should convert unknown error to unknown error', () => {
		const response = toErrorResponse('string error');
		expect(response.ok).toBe(false);
		expect(response.error.code).toBe('UNKNOWN_ERROR');
	});
});

describe('logError', () => {
	it('should log error with context', () => {
		const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		const error = new Error('Test error');
		
		logError(error, { operation: 'test', id: '123' });
		
		expect(consoleSpy).toHaveBeenCalled();
		
		consoleSpy.mockRestore();
	});

	it('should handle GalleryError specially', () => {
		const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const error = new ValidationError('Invalid');
		
		logError(error, { operation: 'validate' });
		
		expect(consoleSpy).toHaveBeenCalled();
		// GalleryErrors are logged at warn level
		expect(consoleSpy.mock.calls[0][0]).toContain('GalleryError');
		
		consoleSpy.mockRestore();
	});
});

describe('withRetry', () => {
	it('should return result on first success', async () => {
		const operation = vi.fn().mockResolvedValue('success');
		const result = await withRetry(operation);
		
		expect(result).toBe('success');
		expect(operation).toHaveBeenCalledTimes(1);
	});

	it('should retry on failure and eventually succeed', async () => {
		const operation = vi.fn()
			.mockRejectedValueOnce(new DatabaseError('insert'))
			.mockResolvedValue('success');
		
		const result = await withRetry(operation, { maxAttempts: 3, delayMs: 10 });
		
		expect(result).toBe('success');
		expect(operation).toHaveBeenCalledTimes(2);
	});

	it('should throw after max attempts', async () => {
		const operation = vi.fn().mockRejectedValue(new DatabaseError('insert'));
		
		await expect(withRetry(operation, { maxAttempts: 3, delayMs: 10 }))
			.rejects.toThrow('Database error');
		
		expect(operation).toHaveBeenCalledTimes(3);
	});

	it('should not retry on non-retryable errors', async () => {
		const nonRetryableError = new Error('Not retryable');
		const operation = vi.fn().mockRejectedValue(nonRetryableError);
		
		await expect(withRetry(operation, { maxAttempts: 3, delayMs: 10 }))
			.rejects.toThrow('Not retryable');
		
		expect(operation).toHaveBeenCalledTimes(1);
	});
});
