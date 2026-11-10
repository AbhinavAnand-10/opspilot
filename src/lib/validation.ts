import type { NewTicketInput } from './types';

/** Server-side request validation. Client checks are for UX only; these are the real ones. */

export const STATUS_TO_DB = { new: 'NEW', open: 'OPEN', pending: 'PENDING', resolved: 'RESOLVED' } as const;
export const PRIORITY_TO_DB = { urgent: 'URGENT', high: 'HIGH', normal: 'NORMAL', low: 'LOW' } as const;
export type StatusKey = keyof typeof STATUS_TO_DB;
export type PriorityKey = keyof typeof PRIORITY_TO_DB;

export const isStatusKey = (v: unknown): v is StatusKey =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(STATUS_TO_DB, v);
export const isPriorityKey = (v: unknown): v is PriorityKey =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(PRIORITY_TO_DB, v);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function parseNewTicket(body: unknown): Parsed<NewTicketInput> {
  if (!isRecord(body)) return { ok: false, error: 'Request body must be a JSON object.' };
  const str = (k: string) => (typeof body[k] === 'string' ? (body[k] as string).trim() : '');
  const name = str('name');
  const email = str('email').toLowerCase();
  const subject = str('subject');
  const message = str('message');
  if (name.length < 2 || name.length > 150) return { ok: false, error: 'Name must be 2 to 150 characters.' };
  if (!EMAIL.test(email) || email.length > 254) return { ok: false, error: 'Enter a valid email address.' };
  if (subject.length < 5 || subject.length > 250) return { ok: false, error: 'Subject must be 5 to 250 characters.' };
  if (message.length < 10 || message.length > 10000) return { ok: false, error: 'Message must be 10 to 10000 characters.' };
  if (CONTROL.test(name + subject + email)) return { ok: false, error: 'Text contains unsupported characters.' };
  return { ok: true, value: { name, email, subject, message } };
}

export function parseMessage(body: unknown): Parsed<{ mode: 'reply' | 'note'; text: string }> {
  if (!isRecord(body)) return { ok: false, error: 'Request body must be a JSON object.' };
  if (body.mode !== 'reply' && body.mode !== 'note') return { ok: false, error: 'Mode must be "reply" or "note".' };
  if (typeof body.text !== 'string') return { ok: false, error: 'Message text is required.' };
  const text = body.text.trim();
  if (!text || text.length > 10000) return { ok: false, error: 'Message must contain 1 to 10000 characters.' };
  return { ok: true, value: { mode: body.mode, text } };
}

export type TicketUpdate =
  | { field: 'status'; value: StatusKey }
  | { field: 'priority'; value: PriorityKey }
  | { field: 'assignee'; value: string | null }
  | { field: 'unread'; value: false };

export function parseTicketUpdate(body: unknown): Parsed<TicketUpdate> {
  if (!isRecord(body)) return { ok: false, error: 'Request body must be a JSON object.' };
  const { field, value } = body;
  if (field === 'status') return isStatusKey(value) ? { ok: true, value: { field, value } } : { ok: false, error: 'Invalid status.' };
  if (field === 'priority') return isPriorityKey(value) ? { ok: true, value: { field, value } } : { ok: false, error: 'Invalid priority.' };
  if (field === 'assignee') {
    if (value === null || value === '') return { ok: true, value: { field, value: null } };
    if (typeof value === 'string' && value.length <= 64) return { ok: true, value: { field, value } };
    return { ok: false, error: 'Invalid assignee.' };
  }
  if (field === 'unread') return value === false ? { ok: true, value: { field, value } } : { ok: false, error: 'Invalid value.' };
  return { ok: false, error: 'Unsupported ticket update.' };
}
