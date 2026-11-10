import { auth } from '../../src/lib/auth';

export const BASE = 'http://localhost:3000';
export const PASSWORD = 'correct horse battery';

export async function signUp(email: string, name: string, password = PASSWORD): Promise<{ cookie: string; status: number; code?: string }> {
  const res = await auth.handler(new Request(`${BASE}/api/auth/sign-up/email`, {
    method: 'POST', headers: { 'content-type': 'application/json', origin: BASE },
    body: JSON.stringify({ name, email, password }),
  }));
  const cookie = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const code = res.ok ? undefined : ((await res.json().catch(() => ({}))) as { code?: string }).code;
  return { cookie, status: res.status, code };
}

export async function signIn(email: string, password: string) {
  return auth.handler(new Request(`${BASE}/api/auth/sign-in/email`, {
    method: 'POST', headers: { 'content-type': 'application/json', origin: BASE },
    body: JSON.stringify({ email, password }),
  }));
}

export async function signOut(cookie: string) {
  return auth.handler(new Request(`${BASE}/api/auth/sign-out`, {
    method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, cookie }, body: '{}',
  }));
}

interface CallOptions { cookie?: string; json?: unknown; rawBody?: string; contentType?: string; origin?: string | null; extraCookie?: string }

export function req(method: string, path: string, o: CallOptions = {}): Request {
  const headers = new Headers();
  const cookie = [o.cookie, o.extraCookie].filter(Boolean).join('; ');
  if (cookie) headers.set('cookie', cookie);
  if (o.origin !== null && method !== 'GET') headers.set('origin', o.origin ?? BASE);
  let body: string | undefined;
  if (o.json !== undefined) { body = JSON.stringify(o.json); headers.set('content-type', 'application/json'); }
  if (o.rawBody !== undefined) { body = o.rawBody; headers.set('content-type', o.contentType ?? 'application/json'); }
  return new Request(`${BASE}${path}`, { method, headers, body });
}

export const params = (ticketNumber: string) => ({ params: Promise.resolve({ ticketNumber }) });
