import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { PRIORITIES, STATUSES } from '@/lib/constants';
import { ago, cap, formatDateTime, slaInfo } from '@/lib/format';
import type { Change } from '@/lib/ticket-logic';
import type { ComposerCommand, DraftStore, Member, Message, Priority, Status, Ticket } from '@/lib/types';
import { Icon } from '../ui/Icon';
import { Avatar, Select } from '../ui/primitives';
import { Composer } from './Composer';

function MessageItem({ m }: { m: Message }) {
  if (m.kind === 'event') {
    return <div className="ev">{m.body}, <span title={formatDateTime(m.at)}>{ago(m.at)}</span></div>;
  }
  const cls = m.kind === 'agent' ? 'a' : m.kind === 'note' ? 'n' : 'c';
  return (
    <article className={`msg ${cls}`}>
      <div className="mh">
        <b>{m.author}</b>
        {m.kind === 'note' && <span className="lock"><Icon name="note" size={12} />Internal note. Only your team can see this.</span>}
        <span className="sp" />
        <time>{formatDateTime(m.at)} ({ago(m.at)})</time>
      </div>
      <p>{m.body}</p>
    </article>
  );
}

interface Props {
  ticket: Ticket;
  aiOpen: boolean;
  onToggleAi: () => void;
  onChange: (id: string, change: Change) => void;
  onSend: (id: string, mode: 'reply' | 'note', text: string) => Promise<boolean>;
  members: Member[];
  canWrite: boolean;
  busy: boolean;
  cmd: ComposerCommand;
  drafts: DraftStore;
  setDrafts: Dispatch<SetStateAction<DraftStore>>;
  onBack: () => void;
}

export function TicketDetail({ ticket: t, aiOpen, onToggleAi, onChange, onSend, cmd, drafts, setDrafts, onBack, members, canWrite, busy }: Props) {
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [t.id, t.messages.length]);
  const [slaText, tone] = slaInfo(t.slaDueAt);
  const c = t.customer;
  // Keep the current assignee selectable even if they are read-only or were removed.
  const assignable = members.filter((m) => m.role !== 'VIEWER' || m.membershipId === t.assigneeId);
  if (t.assigneeId && !assignable.some((m) => m.membershipId === t.assigneeId)) assignable.push({ membershipId: t.assigneeId, name: t.assignee ?? 'Former member', role: 'AGENT' });
  const facts: [string, string | number][] = [['Company', c.company], ['Plan', c.plan], ['Customer since', c.since], ['Past tickets', c.previousTickets]];

  return (
    <div className={`detail${aiOpen ? ' ai' : ''}`}>
      <header className="dh">
        <div className="dtop">
          <button className="btn back" onClick={onBack} aria-label="Back to tickets"><Icon name="back" size={14} /></button>
          <span className="muted sm">{t.id}</span>
          {t.tags.map((g) => <span className="tag" key={g}>{g}</span>)}
          <span className="sp" />
          <button className={`btn${aiOpen ? ' on' : ''}`} aria-pressed={aiOpen} onClick={onToggleAi}>
            <Icon name="spark" size={14} />AI assistant
          </button>
        </div>
        <h2>{t.subject}</h2>
        <div className="ctl">
          <Select label="Status" value={t.status} options={STATUSES.map((x) => [x, cap(x)] as const)} onChange={(v) => onChange(t.id, { field: 'status', value: v as Status })} disabled={!canWrite || busy} />
          <Select label="Priority" value={t.priority} options={PRIORITIES.map((x) => [x, cap(x)] as const)} onChange={(v) => onChange(t.id, { field: 'priority', value: v as Priority })} disabled={!canWrite || busy} />
          <Select label="Assignee" value={t.assigneeId ?? ''} options={[['', 'Unassigned'], ...assignable.map((m) => [m.membershipId, m.name] as const)]} onChange={(v) => onChange(t.id, { field: 'assignee', value: v || null })} disabled={!canWrite || busy} />
          {t.status !== 'resolved' && t.slaDueAt !== null && <span className={`sla ${tone}`}><Icon name="clock" size={14} />SLA: {slaText}</span>}
        </div>
        <div className="cust">
          <Avatar name={c.name} big />
          <div className="ci"><b>{c.name}</b><span>{c.email}</span></div>
          {facts.map(([label, value]) => <div className="cf" key={label}><span>{label}</span><b>{value}</b></div>)}
        </div>
      </header>
      <div className="thread" ref={thread}>{t.messages.map((m) => <MessageItem key={m.id} m={m} />)}</div>
      <Composer key={t.id} ticket={t} cmd={cmd} drafts={drafts} setDrafts={setDrafts} onSend={onSend} canWrite={canWrite} />
    </div>
  );
}
