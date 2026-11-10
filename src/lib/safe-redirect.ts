/**
 * Returns a same-site relative path or the fallback. Rejects absolute URLs,
 * protocol-relative URLs ("//evil.com"), backslash tricks, and control characters,
 * so a "next" query parameter can never send a user to another origin.
 */
export function safeNext(value: string | string[] | null | undefined, fallback = '/'): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || typeof raw !== 'string' || raw.length > 512) return fallback;
  if (!raw.startsWith('/') || raw.startsWith('//')) return fallback;
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return fallback;
  // Percent-encoded control characters or backslashes are never legitimate in an app path.
  if (/%(?:[01][0-9a-f]|7f|5c)/i.test(raw)) return fallback;
  try {
    const base = 'http://opspilot.invalid';
    const url = new URL(raw, base);
    if (url.origin !== base) return fallback;
    if (url.pathname.startsWith('/login') || url.pathname.startsWith('/signup') || url.pathname.startsWith('/api/')) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
