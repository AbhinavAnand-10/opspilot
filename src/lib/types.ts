export type Status = 'new' | 'open' | 'pending' | 'resolved';
export type Priority = 'urgent' | 'high' | 'normal' | 'low';
export type MessageKind = 'customer' | 'agent' | 'note' | 'event';
export type Role = 'OWNER' | 'ADMIN' | 'AGENT' | 'VIEWER';
export type ViewId = 'open' | 'new' | 'mine' | 'none' | 'sla' | 'urgent' | 'done';
/** Load state of the ticket list. */
export type LoadState = 'ok' | 'loading' | 'error' | 'empty';
export type ComposerMode = 'reply' | 'note';
export type Tone = 'Friendly' | 'Concise' | 'Formal';
export type IconName =
  | 'inbox' | 'user' | 'clock' | 'flag' | 'check' | 'search' | 'spark'
  | 'x' | 'book' | 'back' | 'send' | 'note' | 'alert' | 'plus'
  | 'eye' | 'eyeOff' | 'logout' | 'settings' | 'chevron';

export interface Customer {
  name: string;
  email: string;
  company: string;
  plan: string;
  since: string;
  previousTickets: number;
}

/** Timestamps are epoch milliseconds. */
export interface Message {
  id: string;
  kind: MessageKind;
  author: string;
  at: number;
  body: string;
}

export interface AiInsight {
  summary: string;
  steps: string[];
  kbIds: string[];
  draft?: string;
}

export interface Ticket {
  /** Human-readable ticket number, unique within a workspace (for example OP-1042). */
  id: string;
  subject: string;
  customer: Customer;
  status: Status;
  priority: Priority;
  /** Membership id of the assignee, or null. Resolve names through workspace.members. */
  assigneeId: string | null;
  assignee: string | null;
  slaDueAt: number | null;
  tags: string[];
  messages: Message[];
  /** Scripted demo content only. Not connected to any model. */
  ai?: AiInsight;
  unread: boolean;
}

export interface KbArticle {
  id: string;
  title: string;
  category: string;
  excerpt: string;
}

export interface Member {
  membershipId: string;
  name: string;
  role: Role;
}

export interface WorkspaceInfo {
  org: { name: string; slug: string };
  role: Role;
  membershipId: string;
  user: { id: string; name: string; email: string };
  members: Member[];
  workspaces: { slug: string; name: string; role: Role }[];
  /** Derived from role on the server. The server re-checks on every request. */
  canWrite: boolean;
  canManage: boolean;
}

export interface Filters {
  view: ViewId;
  status: Status | 'all';
  priority: Priority | 'all';
  /** 'all', 'none' (unassigned), or a membership id. */
  assignee: string;
  query: string;
}

export interface ComposerCommand {
  n: number;
  mode?: ComposerMode;
  text?: string;
  add?: boolean;
}

/** Unsent drafts keyed by `${ticketId}:reply | note | mode`. See draftKey(). */
export type DraftStore = Record<string, string>;

export interface NewTicketInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}
