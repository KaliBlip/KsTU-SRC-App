import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '@/config/env';
import { getToken } from '@/lib/storage';

/** Normalised error for every failed request. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isNetworkError() {
    return this.status === 0;
  }
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

/** Registered by the auth store so any 401 signs the user out globally. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

type Body = Record<string, string | number | boolean | null | undefined> | FormData;

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: Body;
  /** Set false for public endpoints (login, forgot-password). Default true. */
  auth?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
};

/**
 * Laravel error shapes seen in the Flutter client:
 * - 422: { message, errors: { field: [msg, ...] } } → surface first field error
 * - 401 / others: { message }
 */
function extractMessage(status: number, data: unknown): {
  message: string;
  fieldErrors?: Record<string, string[]>;
} {
  const payload = (data ?? {}) as { message?: string; errors?: Record<string, string[]> };
  if (status === 422 && payload.errors) {
    const first = Object.values(payload.errors)[0]?.[0];
    return { message: first ?? payload.message ?? 'Validation failed', fieldErrors: payload.errors };
  }
  if (payload.message) return { message: payload.message };
  if (status === 401) return { message: 'Your session has expired. Please log in again.' };
  if (status >= 500) return { message: 'Server error. Please try again later.' };
  return { message: 'Something went wrong, try again.' };
}

function toFormBody(body: Record<string, unknown>): string {
  return Object.entries(body)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, signal, timeoutMs = REQUEST_TIMEOUT_MS } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };

  if (auth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let requestBody: string | FormData | undefined;
  if (body instanceof FormData) {
    // Let fetch set the multipart boundary itself.
    requestBody = body;
  } else if (body) {
    // Backend auth endpoints expect application/x-www-form-urlencoded (same as Flutter's http.post).
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    requestBody = toFormBody(body);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  signal?.addEventListener('abort', () => controller.abort());

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: requestBody,
      signal: controller.signal,
    });
  } catch (err) {
    const aborted = (err as Error)?.name === 'AbortError';
    throw new ApiError(
      aborted ? 'Request timed out. Check your connection.' : 'No internet connection.',
      0,
    );
  } finally {
    clearTimeout(timer);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const { message, fieldErrors } = extractMessage(response.status, data);
    const error = new ApiError(message, response.status, fieldErrors);
    if (error.isUnauthorized && auth) onUnauthorized?.();
    throw error;
  }

  return data as T;
}
