import type { Filters, IconName, Priority, Status, Ticket, ViewId } from './types';

export const MIN = 60_000;
export const STATUSES: readonly Status[] = ['new', 'open', 'pending', 'resolved'];
export const PRIORITIES: readonly Priority[] = ['urgent', 'high', 'normal', 'low'];

export interface ViewDef {
  id: ViewId;
  label: string;
  icon: IconName;
  test: (t: Ticket, now: number, meId: string) => boolean;
}

export const VIEWS: readonly ViewDef[] = [
  { id: 'open', label: 'All active', icon: 'inbox', test: (t) => t.status !== 'resolved' },
  { id: 'new', label: 'New', icon: 'note', test: (t) => t.status === 'new' },
  { id: 'mine', label: 'Assigned to me', icon: 'user', test: (t, _now, meId) => t.assigneeId === meId && t.status !== 'resolved' },
  { id: 'none', label: 'Unassigned', icon: 'user', test: (t) => !t.assigneeId && t.status !== 'resolved' },
  { id: 'sla', label: 'SLA at risk', icon: 'clock', test: (t, now) => t.status !== 'resolved' && t.slaDueAt !== null && t.slaDueAt - now < 60 * MIN },
  { id: 'urgent', label: 'Urgent', icon: 'flag', test: (t) => t.priority === 'urgent' && t.status !== 'resolved' },
  { id: 'done', label: 'Resolved', icon: 'check', test: (t) => t.status === 'resolved' },
];

export const INITIAL_FILTERS: Filters = {
  view: 'open',
  status: 'all',
  priority: 'all',
  assignee: 'all',
  query: '',
};
