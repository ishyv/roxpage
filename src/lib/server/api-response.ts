import { json } from '@sveltejs/kit';

export interface ApiErrorBody {
	ok: false;
	error: {
		code: string;
		message: string;
		statusCode: number;
	};
	details?: unknown;
}

export interface ApiSuccessBody<T = unknown> {
	ok: true;
	data: T;
}

/**
 * Return a standardized JSON error response.
 *
 * Every error across the API uses this shape so the frontend can rely on
 * `res.json().error.message` and `.error.code` regardless of the endpoint.
 */
export function apiError(
	code: string,
	message: string,
	status: number,
	details?: unknown
): Response {
	const body: ApiErrorBody = {
		ok: false,
		error: { code, message, statusCode: status },
		...(details !== undefined && { details })
	};
	return json(body, { status });
}

/**
 * Return a standardized JSON success response.
 *
 * For endpoints that already return a specific shape (e.g. a schedule object),
 * you can still use plain `json(data)` — this helper is for when you want the
 * `{ ok: true, data }` envelope.
 */
export function apiSuccess<T>(data: T, status = 200): Response {
	return json({ ok: true, data } satisfies ApiSuccessBody<T>, { status });
}

// ---- Common error shortcuts ----

export function apiBadRequest(message: string, details?: unknown): Response {
	return apiError('BAD_REQUEST', message, 400, details);
}

export function apiNotFound(message = 'Not found'): Response {
	return apiError('NOT_FOUND', message, 404);
}

export function apiConflict(message: string): Response {
	return apiError('CONFLICT', message, 409);
}

export function apiInternalError(message = 'Internal server error'): Response {
	return apiError('INTERNAL_ERROR', message, 500);
}

export function apiInvalidJson(): Response {
	return apiError('INVALID_JSON', 'Invalid JSON body', 400);
}

export function apiValidationFailed(errors: unknown): Response {
	return apiError('VALIDATION_FAILED', 'Validation failed', 400, errors);
}
