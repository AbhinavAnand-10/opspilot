import { cap, shortAgo, slaInfo } from '@/lib/format';
import type { Ticket } from '@/lib/types';
import { Icon } from '../ui/Icon';
import { Avatar, StatusBadge } from '../ui/primitives';

export function TicketRow({ ticket: t, selected, onOpen }: { ticket: Ticket; selected: boolean; onOpen: () => void }) {
  const [slaText, tone] = slaInfo(t.slaDueAt);
  const last = [...t.messages].reverse().find((m) => m.kind !== 'event');
  const prefix = last?.kind === 'agent' ? 'You: ' : last?.kind === 'note' ? 'Note: ' : '';
  return (
    <button id={`row-${t.id}`} role="option" aria-selected={selected} className={`row${t.unread ? ' unread' : ''}`} onClick={onOpen}>
      <div className="r1">
        <span className={`pdot ${t.priority}`} title={`${t.priority} priority`} />
        <span className="subj">{t.subject}</span>
        <span className="muted sm">{last ? shortAgo(last.at) : ''}</span>
      </div>
      <div className="r2">{t.customer.name} <span className="faint">at {t.customer.company}</span></div>
      <div className="r3">{prefix}{last?.body}</div>
      <div className="r4">
        <StatusBadge status={t.status} />
        <span className={`bd pr ${t.priority}`}>{cap(t.priority)}</span>
        {t.status !== 'resolved' && <span className={`sla ${tone}`}><Icon name="clock" size={12} />{slaText}</span>}
        <span className="sp" />
        <Avatar name={t.assignee} />
      </div>
    </button>
  );
}
