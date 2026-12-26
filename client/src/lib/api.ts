import type { MockDraft } from './types';

/** Set VITE_API_URL to point the client at a local server. */
export const API_BASE: string = (import.meta.env.VITE_API_URL || 'https://mockflow-backend.onrender.com').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function api<T>(path: string, token: string | null, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (!token) throw new ApiError('Sign in first', 401);

  let res: Response;
  try {
    res = await fetch(API_BASE + path, {
      method: init.method ?? 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init.body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError("Can't reach the MockFlow server. Check your connection and try again.", 0);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error || data?.message || `Request failed with status ${res.status}`, res.status);
  return data as T;
}

/**
 * The server parses `response` when it arrives as a string, so the JSON text is
 * sent as it is. That also keeps bodies like `"ok"`, `0` and `false` intact.
 */
export const mockPayload = (draft: MockDraft, extras: { flaky: boolean }) => ({
  path: draft.path,
  method: draft.method,
  status: Number(draft.status),
  response: draft.response,
  delay: Number(draft.delay) || 0,
  isDynamic: draft.isDynamic,
  ...(extras.flaky && { failRate: draft.failRate ?? 0, failStatus: draft.failStatus ?? 503 }),
});

export const errorText = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong');

/** A mock's callable URL, with route parameters filled in so it can be pasted and run. */
export const mockUrl = (path: string) => API_BASE + path.replace(/:\w+/g, '1');

const RESERVED = ['/', '/mocks', '/collections', '/start-mock', '/logs/paginated', '/user/delete'];

/** Returns a problem to show the user, or null when the path can be served. */
export function pathProblem(path: string): string | null {
  if (!path.startsWith('/')) return 'Start the path with a slash, like /mock/users.';
  if (/\s/.test(path)) return 'Paths can’t contain spaces.';
  if (/[?#]/.test(path)) return 'Leave out the query string. It is accepted on any request.';
  if (/[*+()[\]{}!\\]/.test(path)) return 'Use letters, numbers, dashes and :params only.';
  if (/:(?![A-Za-z_])/.test(path)) return 'Give the parameter a name, like :id.';
  if (RESERVED.includes(path.replace(/\/+$/, '') || '/')) return 'MockFlow uses this path itself. Add a prefix, like /mock.';
  return null;
}
