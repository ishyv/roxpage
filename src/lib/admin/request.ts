/**
 * Fetch wrapper with timeout and normalized error handling.
 * Used by the outbox sync engine.
 */

export interface RequestResult {
  ok: boolean;
  status: number;
  data: unknown;
  error?: string;
}

export type RequestErrorType = 
  | 'timeout'
  | 'network'
  | 'auth'
  | 'validation'
  | 'server'
  | 'unknown';

export interface RequestError {
  type: RequestErrorType;
  status?: number;
  message: string;
  details?: unknown;
}

/**
 * Make a fetch request with timeout.
 * Returns a normalized result or throws a RequestError.
 */
export async function requestWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = 15000
): Promise<RequestResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    let data: unknown = null;
    const contentType = response.headers.get('content-type');
    
    if (contentType?.includes('application/json')) {
      try {
        data = await response.json();
      } catch {
        data = null;
      }
    }
    
    if (response.ok) {
      return {
        ok: true,
        status: response.status,
        data,
      };
    }
    
    // Handle error responses
    const errorData = data as { error?: string; details?: unknown } | null;
    const errorMessage = errorData?.error || `Request failed with status ${response.status}`;
    
    // Throw categorized error
    if (response.status === 401 || response.status === 403) {
      throw createRequestError('auth', response.status, errorMessage, errorData?.details);
    }
    
    if (response.status === 400 || response.status === 422) {
      throw createRequestError('validation', response.status, errorMessage, errorData?.details);
    }
    
    if (response.status >= 500) {
      throw createRequestError('server', response.status, errorMessage, errorData?.details);
    }
    
    // Other 4xx errors
    throw createRequestError('unknown', response.status, errorMessage, errorData?.details);
    
  } catch (err) {
    clearTimeout(timeoutId);
    
    // Re-throw if already a RequestError
    if (isRequestError(err)) {
      throw err;
    }
    
    // Handle abort (timeout)
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw createRequestError('timeout', undefined, 'Request timed out');
    }
    
    // Handle network errors
    if (err instanceof TypeError && err.message.includes('fetch')) {
      throw createRequestError('network', undefined, 'Network error - unable to connect');
    }
    
    // Generic error
    throw createRequestError('network', undefined, err instanceof Error ? err.message : 'Unknown error');
  }
}

/**
 * Create a RequestError object.
 */
function createRequestError(
  type: RequestErrorType,
  status: number | undefined,
  message: string,
  details?: unknown
): RequestError {
  return { type, status, message, details };
}

/**
 * Type guard for RequestError.
 */
export function isRequestError(err: unknown): err is RequestError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    'message' in err &&
    typeof (err as RequestError).type === 'string'
  );
}

/**
 * Check if the browser is online.
 */
export function isOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine;
}
