import { VIEWS } from './constants';
import type { ComposerMode, Filters, Member, Priority, Status, Ticket } from './types';

/** Pure helpers shared by the client UI and tests. Nothing here touches React, the DOM or the database. */

export type Change =
  | { field: 'status'; value: Status }
  | { field: 'priority'; value: Priority }
  | { field: 'assignee'; value: string | null };

export const draftKey = (ticketId: string, part: ComposerMode | 'mode') => `${ticketId}:${part}`;

export function matchesFilters(t: Ticket, f: Filters, now: number, meId: string): boolean {
  const view = VIEWS.find((v) => v.id === f.view);
  if (!view || !view.test(t, now, meId)) return false;
  if (f.status !== 'all' && t.status !== f.status) return false;
  if (f.priority !== 'all' && t.priority !== f.priority) return false;
  if (f.assignee === 'none') {
    if (t.assigneeId) return false;
  } else if (f.assignee !== 'all' && t.assigneeId !== f.assignee) {
    return false;
  }
  if (f.query) {
    const hay = `${t.subject}${t.id}${t.customer.name}${t.customer.company}`.toLowerCase();
    if (!hay.includes(f.query.toLowerCase())) return false;
  }
  return true;
}

export function changeToast(c: Change, members: Member[]): string {
  if (c.field === 'status') return `Status: ${c.value}`;
  if (c.field === 'priority') return `Priority: ${c.value}`;
  const name = members.find((m) => m.membershipId === c.value)?.name;
  return c.value ? `Assigned to ${name ?? 'teammate'}` : 'Unassigned';
}
