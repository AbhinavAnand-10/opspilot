export class ApiRequestError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
  }
}

interface Options extends Omit<RequestInit, 'body'> {
  json?: unknown;
}

/**
 * Browser-side fetch wrapper: JSON in and out, friendly errors, and one place that handles an
 * expired session (401 sends the user to the login page and then back to where they were).
 */
export async function apiFetch<T>(url: string, { json, headers, ...init }: Options = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      cache: 'no-store',
      credentials: 'same-origin',
      ...init,
      headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw new ApiRequestError('Network error. Check your connection and try again.', 0, 'network');
  }
  if (res.status === 401 && typeof window !== 'undefined') {
    window.location.assign(`/login?reason=expired&next=${encodeURIComponent(window.location.pathname)}`);
    throw new ApiRequestError('Your session has expired. Please sign in again.', 401, 'unauthenticated');
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON body */
  }
  if (!res.ok) {
    const body = (typeof data === 'object' && data !== null ? data : {}) as { error?: unknown; code?: unknown };
    throw new ApiRequestError(
      typeof body.error === 'string' ? body.error : 'Request failed. Please try again.',
      res.status,
      typeof body.code === 'string' ? body.code : undefined,
    );
  }
  return data as T;
}
