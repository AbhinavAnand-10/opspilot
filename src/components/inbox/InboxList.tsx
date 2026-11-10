import type { ReactNode, RefObject } from 'react';
import { PRIORITIES, STATUSES, VIEWS, type ViewDef } from '@/lib/constants';
import { cap } from '@/lib/format';
import type { Filters, LoadState, Member, Priority, Status, Ticket, ViewId } from '@/lib/types';
import { Icon } from '../ui/Icon';
import { EmptyState, Select } from '../ui/primitives';
import { TicketRow } from './TicketRow';

interface Props {
  view: ViewDef;
  filters: Filters;
  load: LoadState;
  loadError: string;
  members: Member[];
  canWrite: boolean;
  canManage: boolean;
  menu: ReactNode;
  onLoadSample: () => void;
  visible: Ticket[];
  hasAnyTickets: boolean;
  selectedId: string | null;
  searchRef: RefObject<HTMLInputElement | null>;
  newTicketRef: RefObject<HTMLButtonElement | null>;
  onFilters: (patch: Partial<Filters>) => void;
  onSelectView: (v: ViewId) => void;
  onOpen: (id: string) => void;
  onClear: () => void;
  onRetry: () => void;
  onNewTicket: () => void;
}

export function InboxList(p: Props) {
  const { filters, load, visible } = p;
  return (
    <section className="inbox" aria-label="Tickets">
      <header className="ih">
        <div className="ihr">
          <h1>{p.view.label}</h1>
          <span className="muted">{load === 'ok' ? visible.length : ''}</span>
          <label className="sel mviews">
            <select aria-label="Saved view" value={filters.view} onChange={(e) => p.onSelectView(e.target.value as ViewId)}>
              {VIEWS.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </label>
          <span className="sp" />
          {p.canWrite && (
            <button ref={p.newTicketRef} className="btn pri sm2" onClick={p.onNewTicket}>
              <Icon name="plus" size={14} />New ticket
            </button>
          )}
          <div className="mmenu">{p.menu}</div>
        </div>
        <div className="search">
          <Icon name="search" size={15} />
          <input ref={p.searchRef} aria-label="Search tickets" placeholder="Search tickets or customers" value={filters.query} onChange={(e) => p.onFilters({ query: e.target.value })} />
          <kbd>/</kbd>
        </div>
        <div className="chips">
          {(['all', ...STATUSES] as const).map((s) => (
            <button key={s} aria-pressed={filters.status === s} onClick={() => p.onFilters({ status: s as Status | 'all' })}>{cap(s)}</button>
          ))}
        </div>
        <div className="frow">
          <Select label="Priority" value={filters.priority} options={[['all', 'Any'], ...PRIORITIES.map((x) => [x, cap(x)] as const)]} onChange={(v) => p.onFilters({ priority: v as Priority | 'all' })} />
          <Select label="Assignee" value={filters.assignee} options={[['all', 'Anyone'], ['none', 'Unassigned'], ...p.members.filter((m) => m.role !== 'VIEWER').map((m) => [m.membershipId, m.name] as const)]} onChange={(v) => p.onFilters({ assignee: v })} />
        </div>
      </header>
      <div className="list" role="listbox" aria-label="Ticket list" aria-busy={load === 'loading'}>
        {load === 'loading' ? (
          [0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} style={{ padding: '14px 16px', borderBottom: '1px solid var(--line)', display: 'grid', gap: 8 }}>
              <div className="sk" style={{ width: '70%' }} /><div className="sk" style={{ width: '40%' }} /><div className="sk" style={{ width: '90%' }} />
            </div>
          ))
        ) : load === 'error' ? (
          <EmptyState icon="alert" title="Couldn't load tickets" description={p.loadError} actionLabel="Try again" onAction={p.onRetry} />
        ) : !p.hasAnyTickets ? (
          <EmptyState
            icon="inbox"
            title="No tickets yet"
            description={p.canWrite ? 'Create a ticket to get started, or explore with sample data.' : 'New conversations will appear here as customers write in.'}
            actionLabel={p.canWrite ? 'New ticket' : undefined}
            onAction={p.canWrite ? p.onNewTicket : undefined}
          >
            {p.canManage && <button className="btn" onClick={p.onLoadSample}>Load sample data</button>}
          </EmptyState>
        ) : !visible.length ? (
          <EmptyState icon="search" title="No tickets match" description="Try a different search term or clear the filters." actionLabel="Clear filters" onAction={p.onClear} />
        ) : (
          visible.map((t) => <TicketRow key={t.id} ticket={t} selected={t.id === p.selectedId} onOpen={() => p.onOpen(t.id)} />)
        )}
      </div>
    </section>
  );
}
