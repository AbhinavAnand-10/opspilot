import { auth } from '@/lib/auth';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
}

/**
 * Validates the Better Auth session cookie in `headers` against the database.
 * This is the single place the app asks "who is this?". Returns null when signed out or expired.
 */
export async function getSessionUser(headers: Headers): Promise<SessionUser | null> {
  const result = await auth.api.getSession({ headers });
  if (!result?.user) return null;
  return { id: result.user.id, name: result.user.name, email: result.user.email };
}
