import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/session';
import { resolveContext, type AuthContext } from '@/lib/workspace';
import { canManage, canWrite } from '@/lib/roles';

export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly code = 'error') {
    super(message);
  }
}

/** Converts any thrown value into a safe JSON response. Never leaks internals or request data. */
export function errorResponse(e: unknown): NextResponse {
  if (e instanceof ApiError) return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
  const detail = e instanceof Error ? `${e.name}: ${e.message.split('\n').pop()}` : 'unknown error';
  console.error('Unhandled API error:', detail.slice(0, 300));
  return NextResponse.json({ error: 'Something went wrong. Please try again.', code: 'internal' }, { status: 500 });
}

const MAX_BODY = 64 * 1024;

export async function readJson(request: Request): Promise<unknown> {
  if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    throw new ApiError(415, 'Content-Type must be application/json.', 'unsupported_media_type');
  }
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > MAX_BODY) throw new ApiError(413, 'Request body is too large.', 'too_large');
  const text = await request.text();
  if (text.length > MAX_BODY) throw new ApiError(413, 'Request body is too large.', 'too_large');
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError(400, 'Request body is not valid JSON.', 'bad_json');
  }
}

/** Defense in depth on top of SameSite cookies: reject browser requests that come from another origin. */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get('origin');
  if (!origin) {
    if (request.headers.get('sec-fetch-site') === 'cross-site') throw new ApiError(403, 'Cross-origin request blocked.', 'bad_origin');
    return;
  }
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    throw new ApiError(403, 'Cross-origin request blocked.', 'bad_origin');
  }
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? new URL(request.url).host;
  if (parsed.host === host) return;
  const configured = process.env.BETTER_AUTH_URL;
  if (configured) {
    try {
      if (new URL(configured).origin === parsed.origin) return;
    } catch {
      /* ignore malformed config */
    }
  }
  throw new ApiError(403, 'Cross-origin request blocked.', 'bad_origin');
}

/**
 * Every protected API route starts here. It validates the session server-side, resolves the active
 * workspace from the caller's memberships (never from client-supplied ids), and enforces the role.
 */
export async function requireContext(request: Request, need: 'read' | 'write' | 'manage' = 'read'): Promise<AuthContext> {
  if (request.method !== 'GET' && request.method !== 'HEAD') assertSameOrigin(request);
  const user = await getSessionUser(request.headers);
  if (!user) throw new ApiError(401, 'Sign in to continue.', 'unauthenticated');
  const ctx = await resolveContext(user, request.headers);
  if (!ctx) throw new ApiError(403, 'You do not have access to a workspace yet.', 'no_workspace');
  if (need === 'write' && !canWrite(ctx.membership.role)) throw new ApiError(403, 'Your role is read-only.', 'forbidden');
  if (need === 'manage' && !canManage(ctx.membership.role)) throw new ApiError(403, 'Only owners and admins can do this.', 'forbidden');
  return ctx;
}
