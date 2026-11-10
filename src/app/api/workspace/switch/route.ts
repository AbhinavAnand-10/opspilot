import { NextResponse } from 'next/server';
import { ApiError, assertSameOrigin, errorResponse, readJson } from '@/lib/api';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/session';
import { isRecord } from '@/lib/validation';
import { WORKSPACE_COOKIE } from '@/lib/workspace';

export const runtime = 'nodejs';

/** Sets the preferred workspace cookie, but only for a workspace the signed-in user belongs to. */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await getSessionUser(request.headers);
    if (!user) throw new ApiError(401, 'Sign in to continue.', 'unauthenticated');
    const body = await readJson(request);
    const slug = isRecord(body) && typeof body.slug === 'string' ? body.slug : '';
    const membership = slug
      ? await prisma.membership.findFirst({ where: { userId: user.id, organization: { slug } }, select: { id: true } })
      : null;
    if (!membership) throw new ApiError(403, 'You do not have access to that workspace.', 'forbidden');
    const res = NextResponse.json({ ok: true });
    res.cookies.set(WORKSPACE_COOKIE, slug, {
      httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 365,
    });
    return res;
  } catch (e) {
    return errorResponse(e);
  }
}
