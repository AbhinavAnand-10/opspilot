/**
 * Import this FIRST in every integration test. It points the app at a throwaway test database
 * and refuses to run against anything that could be real data.
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('Set TEST_DATABASE_URL to a throwaway PostgreSQL database (its name must contain "test").');
const dbName = decodeURIComponent(new URL(url).pathname.slice(1));
if (!/test/i.test(dbName)) throw new Error(`Refusing to run: database name "${dbName}" does not contain "test".`);
for (const k of ['DATABASE_URL', 'DIRECT_URL']) {
  if (process.env[k] && process.env[k] === url) throw new Error(`Refusing to run: TEST_DATABASE_URL equals ${k}.`);
}

process.env.DATABASE_URL = url;
process.env.BETTER_AUTH_URL = 'http://localhost:3000';
process.env.BETTER_AUTH_SECRET = 'test-secret-test-secret-test-secret-123';
(process.env as Record<string, string>).NODE_ENV ??= 'test';

export const testPrisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
// src/lib/prisma.ts reuses globalThis.prisma when present, so the app code runs against the test database.
(globalThis as unknown as { prisma: PrismaClient }).prisma = testPrisma;
export const TEST_DATABASE_URL = url;
