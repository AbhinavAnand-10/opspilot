import { testPrisma } from './helpers/env'; // must stay first: points the app at the test database
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { resetDatabase } from './helpers/db';
import { BASE, PASSWORD, params, req, signIn, signOut, signUp } from './helpers/http';
import { GET as getHealth } from '../src/app/api/health/route';
import { GET as listRoute, POST as createRoute } from '../src/app/api/tickets/route';
import { PATCH as patchRoute } from '../src/app/api/tickets/[ticketNumber]/route';
import { POST as messageRoute } from '../src/app/api/tickets/[ticketNumber]/messages/route';
import { POST as sampleRoute } from '../src/app/api/workspace/sample-data/route';
import { POST as switchRoute } from '../src/app/api/workspace/switch/route';
import { grantMembership } from '../scripts/grant-membership';
import { getSessionUser } from '../src/lib/session';
import { ensureWorkspace, getWorkspaceInfo, WORKSPACE_COOKIE } from '../src/lib/workspace';

const rand = () => Math.random().toString(36).slice(2, 8);
const ticketBody = (n = 'Customer One') => ({ name: n, email: `c-${rand()}@customer.example`, subject: 'Cannot log in to dashboard', message: 'I get an error when I try to sign in.' });

/** Signs up a user, runs onboarding the way the page does, and returns their cookie and workspace. */
async function newUser(label: string) {
  const email = `${label}-${rand()}@team.example`;
  const { cookie, status } = await signUp(email, `${label} Tester`);
  assert.equal(status, 200, 'signup should succeed');
  const user = await getSessionUser(new Headers({ cookie }));
  assert.ok(user, 'session should be valid after signup');
  const ws = await getWorkspaceInfo(user, new Headers({ cookie }));
  return { email, cookie, user, ws };
}

const json = async (r: Response) => ({ status: r.status, body: (await r.json()) as Record<string, any> });

before(async () => { await resetDatabase(); });

describe('unauthenticated access', () => {
  it('rejects every protected route with 401 and no data', async () => {
    const t = 'OP-1001';
    const results = await Promise.all([
      listRoute(req('GET', '/api/tickets')),
      createRoute(req('POST', '/api/tickets', { json: ticketBody() })),
      patchRoute(req('PATCH', `/api/tickets/${t}`, { json: { field: 'status', value: 'open' } }), params(t)),
      messageRoute(req('POST', `/api/tickets/${t}/messages`, { json: { mode: 'reply', text: 'hi there' } }), params(t)),
      sampleRoute(req('POST', '/api/workspace/sample-data', { json: {} })),
      switchRoute(req('POST', '/api/workspace/switch', { json: { slug: 'x' } })),
    ]);
    for (const r of results) assert.equal(r.status, 401);
    assert.equal(await getSessionUser(new Headers()), null);
  });
  it('rejects a forged or garbage session cookie', async () => {
    const r = await listRoute(req('GET', '/api/tickets', { cookie: 'better-auth.session_token=not-a-real-token.abc' }));
    assert.equal(r.status, 401);
  });
  it('health endpoint exposes no counts or data', async () => {
    const { status, body } = await json(await getHealth());
    assert.equal(status, 200);
    assert.deepEqual(body, { ok: true });
  });
});

describe('signup, login, sessions', () => {
  it('signs up, persists the session, and signs out (old cookie stops working)', async () => {
    const email = `sess-${rand()}@team.example`;
    const { cookie } = await signUp(email, 'Session Person');
    assert.equal((await getSessionUser(new Headers({ cookie })))?.email, email);
    assert.equal((await signOut(cookie)).status, 200);
    assert.equal(await getSessionUser(new Headers({ cookie })), null);
    assert.equal((await listRoute(req('GET', '/api/tickets', { cookie }))).status, 401);
  });
  it('rejects a duplicate email with a recognisable error code', async () => {
    const email = `dup-${rand()}@team.example`;
    assert.equal((await signUp(email, 'First')).status, 200);
    const again = await signUp(email, 'Second');
    assert.ok(again.status >= 400 && again.status < 500);
    assert.match(again.code ?? '', /USER_ALREADY_EXISTS/);
    assert.equal(await testPrisma.user.count({ where: { email } }), 1);
  });
  it('rejects wrong password and accepts the right one', async () => {
    const email = `login-${rand()}@team.example`;
    await signUp(email, 'Login Person');
    assert.equal((await signIn(email, 'wrong password!!')).status, 401);
    assert.equal((await signIn(email, PASSWORD)).status, 200);
  });
  it('rejects too-short and too-long passwords at signup, and creates no user', async () => {
    const short = `short-${rand()}@team.example`;
    const a = await signUp(short, 'Short Pw', 'abc123');
    assert.ok(a.status >= 400 && a.status < 500);
    assert.match(a.code ?? '', /PASSWORD_TOO_SHORT/);
    assert.equal(await testPrisma.user.count({ where: { email: short } }), 0);
    const long = `long-${rand()}@team.example`;
    const b = await signUp(long, 'Long Pw', 'x'.repeat(200));
    assert.ok(b.status >= 400 && b.status < 500);
    assert.equal(await testPrisma.user.count({ where: { email: long } }), 0);
  });
});

describe('onboarding and workspaces', () => {
  it('a user with no workspace gets 403 from the API, then onboarding creates exactly one workspace as OWNER', async () => {
    const { cookie } = await signUp(`onb-${rand()}@team.example`, 'Onboard Person');
    assert.equal((await listRoute(req('GET', '/api/tickets', { cookie }))).status, 403);
    const user = (await getSessionUser(new Headers({ cookie })))!;
    await Promise.all([ensureWorkspace(user), ensureWorkspace(user), ensureWorkspace(user), ensureWorkspace(user)]);
    const memberships = await testPrisma.membership.findMany({ where: { userId: user.id } });
    assert.equal(memberships.length, 1, 'concurrent onboarding must not create duplicate workspaces');
    assert.equal(memberships[0].role, 'OWNER');
    assert.equal((await listRoute(req('GET', '/api/tickets', { cookie }))).status, 200);
  });
  it('new signups are never added to an existing (demo) workspace', async () => {
    const demo = await testPrisma.organization.create({ data: { name: 'Demo', slug: 'opspilot-demo' } });
    const a = await newUser('nodemo');
    const rows = await testPrisma.membership.findMany({ where: { userId: a.user.id } });
    assert.ok(rows.every((m) => m.organizationId !== demo.id));
    assert.notEqual(a.ws.org.slug, 'opspilot-demo');
  });
});

describe('cross-organisation isolation', () => {
  it('another organisation cannot read, modify or reply to a ticket (404, data untouched)', async () => {
    const alice = await newUser('alice');
    const bob = await newUser('bob');
    const created = await json(await createRoute(req('POST', '/api/tickets', { cookie: alice.cookie, json: ticketBody() })));
    assert.equal(created.status, 201);
    const num = created.body.ticketNumber as string;

    const bobList = await json(await listRoute(req('GET', '/api/tickets', { cookie: bob.cookie })));
    assert.equal(bobList.body.tickets.length, 0);

    const patch = await patchRoute(req('PATCH', `/api/tickets/${num}`, { cookie: bob.cookie, json: { field: 'status', value: 'resolved' } }), params(num));
    assert.equal(patch.status, 404);
    const msg = await messageRoute(req('POST', `/api/tickets/${num}/messages`, { cookie: bob.cookie, json: { mode: 'note', text: 'sneaky note' } }), params(num));
    assert.equal(msg.status, 404);

    const aliceList = await json(await listRoute(req('GET', '/api/tickets', { cookie: alice.cookie })));
    const t = aliceList.body.tickets.find((x: any) => x.id === num);
    assert.equal(t.status, 'new');
    assert.ok(!t.messages.some((m: any) => /sneaky/.test(m.body)));
  });
  it('a forged workspace cookie cannot grant access to someone else\'s workspace', async () => {
    const alice = await newUser('carol');
    const bob = await newUser('dave');
    await createRoute(req('POST', '/api/tickets', { cookie: alice.cookie, json: ticketBody() }));
    const forged = `${WORKSPACE_COOKIE}=${alice.ws.org.slug}`;
    const list = await json(await listRoute(req('GET', '/api/tickets', { cookie: bob.cookie, extraCookie: forged })));
    assert.equal(list.status, 200);
    assert.equal(list.body.tickets.length, 0, 'Bob still sees only his own workspace');
    const sw = await switchRoute(req('POST', '/api/workspace/switch', { cookie: bob.cookie, json: { slug: alice.ws.org.slug } }));
    assert.equal(sw.status, 403);
  });
  it('client-supplied actor, user and organisation ids are ignored; foreign assignee ids are rejected', async () => {
    const alice = await newUser('erin');
    const bob = await newUser('frank');
    const created = await json(await createRoute(req('POST', '/api/tickets', { cookie: alice.cookie, json: { ...ticketBody(), organizationId: bob.ws.membershipId, actor: 'Mallory', userId: bob.user.id } })));
    const num = created.body.ticketNumber as string;
    const row = await testPrisma.ticket.findFirstOrThrow({ where: { ticketNumber: num, organization: { slug: alice.ws.org.slug } } });
    assert.equal(row.organizationId, (await testPrisma.organization.findUniqueOrThrow({ where: { slug: alice.ws.org.slug } })).id);
    const foreign = await patchRoute(req('PATCH', `/api/tickets/${num}`, { cookie: alice.cookie, json: { field: 'assignee', value: bob.ws.membershipId, actor: 'Mallory' } }), params(num));
    assert.equal(foreign.status, 400);
    const ok = await json(await patchRoute(req('PATCH', `/api/tickets/${num}`, { cookie: alice.cookie, json: { field: 'priority', value: 'high', actor: 'Mallory', actorUserId: bob.user.id } }), params(num)));
    assert.equal(ok.status, 200);
    const events = await testPrisma.auditEvent.findMany({ where: { ticketId: row.id } });
    assert.ok(events.every((e) => e.actorUserId === alice.user.id), 'audit actor is always the session user');
  });
});

describe('ticket lifecycle and persistence', () => {
  it('creates, lists, updates and replies, recording the authenticated actor', async () => {
    const u = await newUser('gina');
    const created = await json(await createRoute(req('POST', '/api/tickets', { cookie: u.cookie, json: ticketBody() })));
    assert.equal(created.status, 201);
    const num = created.body.ticketNumber as string;
    assert.match(num, /^OP-\d+$/);

    const call = async (field: string, value: unknown) => json(await patchRoute(req('PATCH', `/api/tickets/${num}`, { cookie: u.cookie, json: { field, value } }), params(num)));
    assert.equal((await call('status', 'pending')).body.ticket.status, 'pending');
    assert.equal((await call('priority', 'urgent')).body.ticket.priority, 'urgent');
    const assigned = await call('assignee', u.ws.membershipId);
    assert.equal(assigned.body.ticket.assigneeId, u.ws.membershipId);
    assert.equal(assigned.body.ticket.assignee, u.ws.user.name);
    assert.equal((await call('assignee', null)).body.ticket.assigneeId, null);

    const noop = await call('status', 'pending');
    assert.equal(noop.body.changed, false, 'setting the same value is a no-op');

    const reply = await json(await messageRoute(req('POST', `/api/tickets/${num}/messages`, { cookie: u.cookie, json: { mode: 'reply', text: 'Thanks, looking into it.' } }), params(num)));
    assert.equal(reply.status, 201);
    const note = await json(await messageRoute(req('POST', `/api/tickets/${num}/messages`, { cookie: u.cookie, json: { mode: 'note', text: 'Internal: check logs.' } }), params(num)));
    assert.equal(note.status, 201);

    // "Refresh": a brand-new list request must show exactly what was saved, with no duplicates.
    const list = await json(await listRoute(req('GET', '/api/tickets', { cookie: u.cookie })));
    const t = list.body.tickets.find((x: any) => x.id === num);
    assert.equal(t.status, 'pending');
    assert.equal(t.priority, 'urgent');
    assert.equal(list.body.tickets.filter((x: any) => x.id === num).length, 1);
    const kinds = t.messages.map((m: any) => m.kind);
    assert.equal(kinds.filter((k: string) => k === 'agent').length, 1);
    assert.equal(kinds.filter((k: string) => k === 'note').length, 1);
    assert.equal(t.messages.find((m: any) => m.kind === 'note').author, u.ws.user.name);

    const row = await testPrisma.ticket.findFirstOrThrow({ where: { ticketNumber: num, organizationId: (await testPrisma.membership.findUniqueOrThrow({ where: { id: u.ws.membershipId } })).organizationId } });
    const msgs = await testPrisma.message.findMany({ where: { ticketId: row.id, kind: { in: ['AGENT', 'NOTE', 'EVENT'] } } });
    assert.ok(msgs.every((m) => m.authorUserId === u.user.id), 'every agent-side message is attributed to the session user');
    const audits = await testPrisma.auditEvent.findMany({ where: { ticketId: row.id } });
    assert.ok(audits.length >= 6 && audits.every((a) => a.actorUserId === u.user.id));
    assert.ok(!audits.some((a) => /looking into it|check logs/.test(JSON.stringify(a))), 'message bodies are not copied into the audit log');
  });
  it('the first reply on a New ticket moves it to Open; a note does not', async () => {
    const u = await newUser('hank');
    const a = (await json(await createRoute(req('POST', '/api/tickets', { cookie: u.cookie, json: ticketBody() })))).body.ticketNumber as string;
    const b = (await json(await createRoute(req('POST', '/api/tickets', { cookie: u.cookie, json: ticketBody() })))).body.ticketNumber as string;
    const n = await json(await messageRoute(req('POST', `/api/tickets/${a}/messages`, { cookie: u.cookie, json: { mode: 'note', text: 'just a note' } }), params(a)));
    assert.equal(n.body.ticket.status, 'new');
    const r = await json(await messageRoute(req('POST', `/api/tickets/${b}/messages`, { cookie: u.cookie, json: { mode: 'reply', text: 'hello customer' } }), params(b)));
    assert.equal(r.body.promoted, true);
    assert.equal(r.body.ticket.status, 'open');
  });
  it('concurrent ticket creation never produces duplicate numbers', async () => {
    const u = await newUser('ivy');
    const results = await Promise.all(Array.from({ length: 6 }, () => createRoute(req('POST', '/api/tickets', { cookie: u.cookie, json: ticketBody() }))));
    assert.ok(results.every((r) => r.status === 201), `statuses: ${results.map((r) => r.status)}`);
    const nums = await Promise.all(results.map(async (r) => (await r.json()).ticketNumber as string));
    assert.equal(new Set(nums).size, 6);
  });
  it('reopening a customer on an existing email does not overwrite the customer record', async () => {
    const u = await newUser('june');
    const email = `same-${rand()}@customer.example`;
    await createRoute(req('POST', '/api/tickets', { cookie: u.cookie, json: { ...ticketBody('Original Name'), email } }));
    await createRoute(req('POST', '/api/tickets', { cookie: u.cookie, json: { ...ticketBody('Different Name'), email } }));
    const c = await testPrisma.customer.findMany({ where: { email } });
    assert.equal(c.length, 1);
    assert.equal(c[0].name, 'Original Name');
  });
});

describe('validation and error handling', () => {
  it('rejects invalid input with 400 and a non-sensitive message', async () => {
    const u = await newUser('kate');
    const bad: unknown[] = [
      { ...ticketBody(), name: 'x' }, { ...ticketBody(), email: 'not-an-email' }, { ...ticketBody(), subject: 'hey' },
      { ...ticketBody(), message: 'short' }, { ...ticketBody(), message: 'x'.repeat(10001) }, { ...ticketBody(), name: 123 }, [], null, 'text',
    ];
    for (const json_ of bad) {
      const r = await createRoute(req('POST', '/api/tickets', { cookie: u.cookie, json: json_ }));
      assert.equal(r.status, 400, JSON.stringify(json_).slice(0, 60));
    }
  });
  it('handles malformed JSON, wrong content type and oversized bodies', async () => {
    const u = await newUser('liam');
    assert.equal((await createRoute(req('POST', '/api/tickets', { cookie: u.cookie, rawBody: '{not json' }))).status, 400);
    assert.equal((await createRoute(req('POST', '/api/tickets', { cookie: u.cookie, rawBody: 'a=b', contentType: 'text/plain' }))).status, 415);
    assert.equal((await createRoute(req('POST', '/api/tickets', { cookie: u.cookie, rawBody: JSON.stringify({ x: 'y'.repeat(70000) }) }))).status, 413);
  });
  it('rejects invalid enums and fields on update, and reports unknown tickets as 404', async () => {
    const u = await newUser('mia');
    const num = (await json(await createRoute(req('POST', '/api/tickets', { cookie: u.cookie, json: ticketBody() })))).body.ticketNumber as string;
    const patch = async (n: string, j: unknown) => (await patchRoute(req('PATCH', `/api/tickets/${encodeURIComponent(n)}`, { cookie: u.cookie, json: j }), params(n))).status;
    assert.equal(await patch(num, { field: 'status', value: 'archived' }), 400);
    assert.equal(await patch(num, { field: 'priority', value: 'SUPER' }), 400);
    assert.equal(await patch(num, { field: 'status', value: '__proto__' }), 400);
    assert.equal(await patch(num, { field: 'subject', value: 'hacked' }), 400);
    assert.equal(await patch(num, { field: 'assignee', value: 42 }), 400);
    assert.equal(await patch('OP-9999', { field: 'status', value: 'open' }), 404);
    assert.equal(await patch('../../etc/passwd', { field: 'status', value: 'open' }), 404);
    const msg = async (j: unknown) => (await messageRoute(req('POST', `/api/tickets/${num}/messages`, { cookie: u.cookie, json: j }), params(num))).status;
    assert.equal(await msg({ mode: 'shout', text: 'hello' }), 400);
    assert.equal(await msg({ mode: 'reply', text: '   ' }), 400);
    assert.equal(await msg({ mode: 'reply', text: 'z'.repeat(10001) }), 400);
  });
  it('blocks browser requests from another origin', async () => {
    const u = await newUser('noah');
    const r = await createRoute(req('POST', '/api/tickets', { cookie: u.cookie, json: ticketBody(), origin: 'https://evil.example' }));
    assert.equal(r.status, 403);
    const same = await createRoute(req('POST', '/api/tickets', { cookie: u.cookie, json: ticketBody(), origin: BASE }));
    assert.equal(same.status, 201);
  });
  it('returns a generic 500 (no internals) when the database call fails', async () => {
    const u = await newUser('olga');
    const original = testPrisma.ticket.findMany;
    (testPrisma.ticket as any).findMany = async () => { throw new Error('connection to SECRET-HOST failed password=hunter2'); };
    const origErr = console.error; console.error = () => {};
    try {
      const r = await json(await listRoute(req('GET', '/api/tickets', { cookie: u.cookie })));
      assert.equal(r.status, 500);
      assert.ok(!JSON.stringify(r.body).includes('SECRET-HOST') && !JSON.stringify(r.body).includes('hunter2'));
    } finally { (testPrisma.ticket as any).findMany = original; console.error = origErr; }
  });
});

describe('roles', () => {
  it('VIEWER can read but not write; only OWNER/ADMIN can load sample data, and only into their own workspace', async () => {
    const owner = await newUser('pat');
    const viewer = await newUser('quinn');
    const outsider = await newUser('rob');
    const org = await testPrisma.organization.findUniqueOrThrow({ where: { slug: owner.ws.org.slug } });
    await createRoute(req('POST', '/api/tickets', { cookie: owner.cookie, json: ticketBody() }));
    const vm = await testPrisma.membership.create({ data: { organizationId: org.id, userId: viewer.user.id, role: 'VIEWER' } });
    const asViewer = { cookie: viewer.cookie, extraCookie: `${WORKSPACE_COOKIE}=${owner.ws.org.slug}` };

    assert.equal((await switchRoute(req('POST', '/api/workspace/switch', { cookie: viewer.cookie, json: { slug: owner.ws.org.slug } }))).status, 200);
    const list = await json(await listRoute(req('GET', '/api/tickets', asViewer)));
    assert.equal(list.status, 200);
    const num = list.body.tickets[0].id as string;
    assert.equal((await createRoute(req('POST', '/api/tickets', { ...asViewer, json: ticketBody() }))).status, 403);
    assert.equal((await patchRoute(req('PATCH', `/api/tickets/${num}`, { ...asViewer, json: { field: 'status', value: 'open' } }), params(num))).status, 403);
    assert.equal((await messageRoute(req('POST', `/api/tickets/${num}/messages`, { ...asViewer, json: { mode: 'reply', text: 'viewer reply' } }), params(num))).status, 403);
    assert.equal((await sampleRoute(req('POST', '/api/workspace/sample-data', { ...asViewer, json: {} }))).status, 403);
    // viewers cannot be assigned tickets
    const bad = await patchRoute(req('PATCH', `/api/tickets/${num}`, { cookie: owner.cookie, json: { field: 'assignee', value: vm.id } }), params(num));
    assert.equal(bad.status, 400);

    // sample data: refused on a non-empty workspace, allowed (once) on an empty one, isolated per workspace
    assert.equal((await sampleRoute(req('POST', '/api/workspace/sample-data', { cookie: owner.cookie, json: {} }))).status, 409);
    const before = await testPrisma.ticket.count({ where: { organization: { slug: outsider.ws.org.slug } } });
    const loaded = await sampleRoute(req('POST', '/api/workspace/sample-data', { cookie: outsider.cookie, json: {} }));
    assert.equal(loaded.status, 201);
    assert.equal(before, 0);
    assert.equal(await testPrisma.ticket.count({ where: { organization: { slug: outsider.ws.org.slug } } }), 8);
    assert.equal((await sampleRoute(req('POST', '/api/workspace/sample-data', { cookie: outsider.cookie, json: {} }))).status, 409);
    assert.equal(await testPrisma.ticket.count({ where: { organization: { slug: owner.ws.org.slug } } }), 1, 'other workspaces are untouched');
  });
});

describe('operator grant script', () => {
  it('grants access only to an existing user in an existing workspace, with a valid role', async () => {
    const owner = await newUser('sam');
    const guest = await newUser('tina');
    await assert.rejects(() => grantMembership(testPrisma, 'nobody@team.example', owner.ws.org.slug, 'ADMIN'), /No user/);
    await assert.rejects(() => grantMembership(testPrisma, guest.email, 'no-such-workspace', 'ADMIN'), /No workspace/);
    await assert.rejects(() => grantMembership(testPrisma, guest.email, owner.ws.org.slug, 'GOD'), /Role must be/);
    assert.equal((await listRoute(req('GET', '/api/tickets', { cookie: guest.cookie, extraCookie: `${WORKSPACE_COOKIE}=${owner.ws.org.slug}` }))).status, 200);
    await createRoute(req('POST', '/api/tickets', { cookie: owner.cookie, json: ticketBody() }));
    const before = await json(await listRoute(req('GET', '/api/tickets', { cookie: guest.cookie, extraCookie: `${WORKSPACE_COOKIE}=${owner.ws.org.slug}` })));
    assert.equal(before.body.tickets.length, 0, 'before the grant the guest still sees only their own workspace');
    await grantMembership(testPrisma, guest.email, owner.ws.org.slug, 'AGENT');
    const after = await json(await listRoute(req('GET', '/api/tickets', { cookie: guest.cookie, extraCookie: `${WORKSPACE_COOKIE}=${owner.ws.org.slug}` })));
    assert.equal(after.body.tickets.length, 1, 'after the grant, switching workspace shows the granted workspace');
  });
});

