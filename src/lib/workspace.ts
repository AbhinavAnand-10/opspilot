import { randomBytes } from 'node:crypto';
import { Prisma } from '../generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { canManage, canWrite } from '@/lib/roles';
import type { SessionUser } from '@/lib/session';
import type { Role, WorkspaceInfo } from '@/lib/types';

export const WORKSPACE_COOKIE = 'opspilot_workspace';

export interface AuthContext {
  user: SessionUser;
  org: { id: string; name: string; slug: string };
  membership: { id: string; role: Role };
}

export function readCookie(headers: Headers, name: string): string | null {
  const raw = headers.get('cookie');
  if (!raw) return null;
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) {
      try {
        return decodeURIComponent(part.slice(i + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'workspace';

const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError ? e.code === 'P2002' : (e as { code?: string } | null)?.code === 'P2002';

/**
 * Onboarding: a user with no membership gets their own new workspace and becomes its OWNER.
 * Idempotent and safe under concurrent calls (per-user advisory lock inside a transaction).
 * It never grants access to any existing workspace.
 */
export async function ensureWorkspace(user: Pick<SessionUser, 'id' | 'name'>): Promise<void> {
  if (await prisma.membership.findFirst({ where: { userId: user.id }, select: { id: true } })) return;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`;
        if ((await tx.membership.count({ where: { userId: user.id } })) > 0) return;
        const first = user.name.trim().split(/\s+/)[0] || 'My';
        const org = await tx.organization.create({
          data: { name: `${first}'s workspace`, slug: `${slugify(first)}-${randomBytes(3).toString('hex')}` },
        });
        const membership = await tx.membership.create({ data: { organizationId: org.id, userId: user.id, role: 'OWNER' } });
        await tx.auditEvent.create({
          data: { organizationId: org.id, actorUserId: user.id, action: 'workspace.created', summary: `${user.name} created the workspace`, metadata: { membershipId: membership.id } },
        });
      });
      return;
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  }
  throw new Error('Could not create workspace');
}

async function membershipsFor(userId: string) {
  return prisma.membership.findMany({
    where: { userId },
    include: { organization: { select: { id: true, name: true, slug: true } } },
    orderBy: { createdAt: 'asc' },
  });
}

/**
 * Picks the active workspace. The cookie only expresses a preference: it is honoured only if the
 * signed-in user has a membership in that workspace, otherwise their oldest membership is used.
 */
export async function resolveContext(user: SessionUser, headers: Headers): Promise<AuthContext | null> {
  const memberships = await membershipsFor(user.id);
  if (!memberships.length) return null;
  const preferred = readCookie(headers, WORKSPACE_COOKIE);
  const picked = memberships.find((m) => m.organization.slug === preferred) ?? memberships[0];
  return { user, org: picked.organization, membership: { id: picked.id, role: picked.role } };
}

export async function getWorkspaceInfo(user: SessionUser, headers: Headers): Promise<WorkspaceInfo> {
  await ensureWorkspace(user);
  const ctx = await resolveContext(user, headers);
  if (!ctx) throw new Error('Workspace unavailable');
  const [members, memberships] = await Promise.all([
    prisma.membership.findMany({
      where: { organizationId: ctx.org.id },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: 'asc' },
    }),
    membershipsFor(user.id),
  ]);
  return {
    org: { name: ctx.org.name, slug: ctx.org.slug },
    role: ctx.membership.role,
    membershipId: ctx.membership.id,
    user,
    members: members.map((m) => ({ membershipId: m.id, name: m.user.name, role: m.role })),
    workspaces: memberships.map((m) => ({ slug: m.organization.slug, name: m.organization.name, role: m.role })),
    canWrite: canWrite(ctx.membership.role),
    canManage: canManage(ctx.membership.role),
  };
}
