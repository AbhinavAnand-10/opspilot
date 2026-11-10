import { MIN } from './constants';

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const initials = (n: string) => n.split(' ').map((w) => w[0]).join('');

export function duration(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ${Math.round(minutes % 60)}m`;
  return `${Math.floor(minutes / 1440)}d`;
}

export function ago(t: number, now = Date.now()): string {
  const m = (now - t) / MIN;
  return m < 1 ? 'just now' : `${duration(m)} ago`;
}

export function shortAgo(t: number, now = Date.now()): string {
  const m = Math.round((now - t) / MIN);
  if (m < 1) return 'now';
  if (m < 60) return `${m}m`;
  if (m < 1440) return `${Math.round(m / 60)}h`;
  return `${Math.round(m / 1440)}d`;
}

export const formatDateTime = (t: number) =>
  new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export type SlaTone = 'red' | 'amb' | '';

export function slaInfo(due: number | null, now = Date.now()): [string, SlaTone] {
  if (due === null) return ['No SLA', ''];
  const m = (due - now) / MIN;
  if (m < 0) return [`Overdue ${duration(-m)}`, 'red'];
  if (m < 60) return [`Due in ${duration(m)}`, 'amb'];
  return [`Due in ${duration(m)}`, ''];
}
