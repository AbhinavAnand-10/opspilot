/**
 * Operator tool: give an EXISTING user a membership in an EXISTING workspace.
 *
 *   npx tsx scripts/grant-membership.ts you@example.com opspilot-demo ADMIN
 *
 * Runs on your machine with your DATABASE_URL. It is deliberately not an HTTP route, so signing up
 * never grants access to any existing workspace. It creates no users and no workspaces.
 */
import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import { PrismaNeon } from '@prisma/adapter-neon';
import { PrismaClient } from '../src/generated/prisma/client';

const ROLES = ['OWNER', 'ADMIN', 'AGENT', 'VIEWER'] as const;
type Role = (typeof ROLES)[number];

export async function grantMembership(db: PrismaClient, email: string, slug: string, role: string) {
  if (!ROLES.includes(role as Role)) throw new Error(`Role must be one of ${ROLES.join(', ')}.`);
  const user = await db.user.findUnique({ where: { email: email.toLowerCase() }, select: { id: true } });
  if (!user) throw new Error(`No user with email ${email}. Sign up first, then run this again.`);
  const org = await db.organization.findUnique({ where: { slug }, select: { id: true } });
  if (!org) throw new Error(`No workspace with slug "${slug}".`);
  return db.membership.upsert({
    where: { organizationId_userId: { organizationId: org.id, userId: user.id } },
    update: { role: role as Role },
    create: { organizationId: org.id, userId: user.id, role: role as Role },
    select: { id: true, role: true },
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [email, slug, role = 'ADMIN'] = process.argv.slice(2);
  const url = process.env.DATABASE_URL;
  if (!email || !slug) { console.error('Usage: npx tsx scripts/grant-membership.ts <email> <workspace-slug> [OWNER|ADMIN|AGENT|VIEWER]'); process.exit(1); }
  if (!url) { console.error('DATABASE_URL is missing from .env'); process.exit(1); }
  const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString: url }) });
  grantMembership(db, email, slug, role.toUpperCase())
    .then((m) => console.log(`Done: ${email} is now ${m.role} in "${slug}". Switch workspace from the account menu.`))
    .catch((e: Error) => { console.error(e.message); process.exitCode = 1; })
    .finally(() => db.$disconnect());
}
