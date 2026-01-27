/**
 * Gallery system error classes and handling
 * Provides structured error types for better user feedback
 */

export class GalleryError extends Error {
	constructor(
		message: string,
		public code: string,
		public statusCode: number = 500,
		public userMessage?: string,
		public details?: Record<string, unknown>
	) {
		super(message);
		this.name = 'GalleryError';
	}
}

export class ValidationError extends GalleryError {
	constructor(message: string, userMessage?: string, details?: Record<string, unknown>) {
		super(message, 'VALIDATION_ERROR', 400, userMessage || message, details);
		this.name = 'ValidationError';
	}
}

export class NotFoundError extends GalleryError {
	constructor(id: string) {
		super(
			`Gallery item not found: ${id}`,
			'NOT_FOUND',
			404,
			'The requested gallery item could not be found.'
		);
		this.name = 'NotFoundError';
	}
}

export class DuplicateError extends GalleryError {
	constructor(field: string, value: string) {
		super(
			`Duplicate ${field}: ${value}`,
			'DUPLICATE_ERROR',
			409,
			`An item with this ${field} already exists.`
		);
		this.name = 'DuplicateError';
	}
}

export class ConflictError extends GalleryError {
	constructor(message: string, details?: Record<string, unknown>) {
		super(
			message,
			'CONFLICT',
			409,
			'This item was updated elsewhere. Please refresh and try again.',
			details
		);
		this.name = 'ConflictError';
	}
}

export class UrlValidationError extends GalleryError {
	constructor(message: string) {
		super(
			message,
			'URL_VALIDATION_ERROR',
			400,
			'The provided URL is not a valid image. Please check the URL and try again.'
		);
		this.name = 'UrlValidationError';
	}
}

export class DatabaseError extends GalleryError {
	constructor(operation: string, originalError?: unknown) {
		const errorMsg = originalError instanceof Error ? originalError.message : 'Unknown error';
		super(
			`Database error during ${operation}: ${errorMsg}`,
			'DATABASE_ERROR',
			500,
			'Unable to save changes. Please try again in a moment.'
		);
		this.name = 'DatabaseError';
	}
}

export class NetworkError extends GalleryError {
	constructor(url: string, originalError?: unknown) {
		super(
			`Network error accessing ${url}: ${originalError instanceof Error ? originalError.message : 'Unknown error'}`,
			'NETWORK_ERROR',
			502,
			'Unable to reach the image server. The URL may be invalid or the server is down.'
		);
		this.name = 'NetworkError';
	}
}

export class FileSystemError extends GalleryError {
	constructor(operation: string, path: string) {
		super(
			`File system error during ${operation}: ${path}`,
			'FILESYSTEM_ERROR',
			500,
			'Unable to access the image file. Please verify the file exists.'
		);
		this.name = 'FileSystemError';
	}
}

export class AuthError extends GalleryError {
	constructor() {
		super(
			'Authentication required',
			'AUTH_REQUIRED',
			401,
			'You must be logged in to perform this action.'
		);
		this.name = 'AuthError';
	}
}

export class RateLimitError extends GalleryError {
	constructor(retryAfter: number) {
		super(
			'Rate limit exceeded',
			'RATE_LIMIT',
			429,
			`Too many requests. Please wait ${retryAfter} seconds and try again.`
		);
		this.name = 'RateLimitError';
	}
}

/**
 * Error response for API endpoints.
 * Shape: { ok: false, error: { code, message, userMessage, statusCode, details? } }
 */
export interface ErrorResponse {
	ok: false;
	error: {
		code: string;
		message: string;
		userMessage: string;
		statusCode: number;
		details?: Record<string, unknown>;
	};
}

/**
 * Convert any error to a standardized ErrorResponse
 */
export function toErrorResponse(error: unknown): ErrorResponse {
	if (error instanceof GalleryError) {
		const details =
			error.details ??
			('validationErrors' in error
				? { fieldErrors: (error as unknown as { validationErrors: Record<string, string> }).validationErrors }
				: undefined);
		return {
			ok: false,
			error: {
				code: error.code,
				message: error.message,
				userMessage: error.userMessage || error.message,
				statusCode: error.statusCode,
				...(details ? { details } : {})
			}
		};
	}

	if (error instanceof Error) {
		return {
			ok: false,
			error: {
				code: 'UNKNOWN_ERROR',
				message: error.message,
				userMessage: 'An unexpected error occurred. Please try again.',
				statusCode: 500
			}
		};
	}

	return {
		ok: false,
		error: {
			code: 'UNKNOWN_ERROR',
			message: 'Unknown error occurred',
			userMessage: 'An unexpected error occurred. Please try again.',
			statusCode: 500
		}
	};
}

/**
 * Log error with appropriate level
 */
export function logError(error: unknown, context?: Record<string, unknown>): void {
	const timestamp = new Date().toISOString();
	
	if (error instanceof GalleryError) {
		// Expected errors - log at warn level
		console.warn(`[${timestamp}] GalleryError (${error.code}):`, error.message, context);
	} else {
		// Unexpected errors - log at error level with stack
		console.error(`[${timestamp}] Unexpected error:`, error, context);
	}
}

/**
 * Retry wrapper for async operations
 */
export async function withRetry<T>(
	operation: () => Promise<T>,
	options: {
		maxAttempts?: number;
		delayMs?: number;
		backoffMultiplier?: number;
		shouldRetry?: (error: unknown) => boolean;
	} = {}
): Promise<T> {
	const {
		maxAttempts = 3,
		delayMs = 1000,
		backoffMultiplier = 2,
		shouldRetry = (e) => e instanceof DatabaseError || e instanceof NetworkError
	} = options;

	let lastError: unknown;
	let currentDelay = delayMs;

	for (let attempt = 1; attempt <= maxAttempts; attempt++) {
		try {
			return await operation();
		} catch (error) {
			lastError = error;
			
			if (attempt === maxAttempts || !shouldRetry(error)) {
				throw error;
			}

			console.warn(`[Retry ${attempt}/${maxAttempts}] Operation failed, retrying in ${currentDelay}ms...`);
			await new Promise(resolve => setTimeout(resolve, currentDelay));
			currentDelay *= backoffMultiplier;
		}
	}

	throw lastError;
}
