import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { safeNext } from '../src/lib/safe-redirect';
import { matchesFilters } from '../src/lib/ticket-logic';
import { INITIAL_FILTERS } from '../src/lib/constants';
import type { Ticket } from '../src/lib/types';

describe('safeNext (open-redirect protection)', () => {
  const bad = ['//evil.example', 'https://evil.example', 'http://evil.example/x', '/\\evil.example', '\\\\evil.example', 'javascript:alert(1)', '/login', '/signup?x=1', '/api/auth/sign-out', '/%0d%0aSet-Cookie:x', '', 'evil', '/a\u0000b', '/' + 'a'.repeat(600)];
  for (const v of bad) it(`rejects ${JSON.stringify(v).slice(0, 40)}`, () => assert.equal(safeNext(v), '/'));
  it('allows normal in-app paths', () => {
    assert.equal(safeNext('/settings'), '/settings');
    assert.equal(safeNext('/?view=new#top'), '/?view=new#top');
    assert.equal(safeNext(undefined), '/');
    assert.equal(safeNext(['/settings', '//x']), '/settings');
  });
});

const t = (o: Partial<Ticket>): Ticket => ({ id: 'OP-1', subject: 'Hello', customer: { name: 'A', email: 'a@x.example', company: 'Co', plan: 'x', since: 'x', previousTickets: 0 }, status: 'open', priority: 'normal', assigneeId: null, assignee: null, slaDueAt: null, tags: [], messages: [], unread: false, ...o });

describe('matchesFilters', () => {
  it('uses the signed-in membership for "Assigned to me" and tolerates tickets without an SLA', () => {
    const f = { ...INITIAL_FILTERS, view: 'mine' as const };
    assert.equal(matchesFilters(t({ assigneeId: 'm1' }), f, Date.now(), 'm1'), true);
    assert.equal(matchesFilters(t({ assigneeId: 'm2' }), f, Date.now(), 'm1'), false);
    assert.equal(matchesFilters(t({}), { ...INITIAL_FILTERS, view: 'sla' }, Date.now(), 'm1'), false);
  });
  it('filters by assignee id, none, status, priority and query', () => {
    const base = INITIAL_FILTERS;
    assert.equal(matchesFilters(t({ assigneeId: null }), { ...base, assignee: 'none' }, 0, 'm'), true);
    assert.equal(matchesFilters(t({ assigneeId: 'm9' }), { ...base, assignee: 'none' }, 0, 'm'), false);
    assert.equal(matchesFilters(t({ status: 'new' }), { ...base, status: 'open' }, 0, 'm'), false);
    assert.equal(matchesFilters(t({ priority: 'urgent' }), { ...base, priority: 'urgent' }, 0, 'm'), true);
    assert.equal(matchesFilters(t({ subject: 'Billing issue' }), { ...base, query: 'billing' }, 0, 'm'), true);
  });
});
