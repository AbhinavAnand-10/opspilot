'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_FILTERS, VIEWS } from '@/lib/constants';
import { apiFetch, ApiRequestError } from '@/lib/api-client';
import { changeToast, matchesFilters, type Change } from '@/lib/ticket-logic';
import type {
  ComposerCommand, ComposerMode, DraftStore, Filters, LoadState, NewTicketInput, Ticket, ViewId, WorkspaceInfo,
} from '@/lib/types';
import { AIPanel } from './AIPanel';
import { InboxList } from './InboxList';
import { NewTicketDialog } from './NewTicketDialog';
import { Sidebar } from './Sidebar';
import { TicketDetail } from './TicketDetail';
import { UserMenu } from '../shell/UserMenu';
import { Icon } from '../ui/Icon';
import { EmptyState } from '../ui/primitives';

const NO_TICKETS: Ticket[] = [];
const CLEARED = { query: '', status: 'all', priority: 'all', assignee: 'all' } as const;
const errMessage = (e: unknown) => (e instanceof ApiRequestError ? e.message : 'Something went wrong. Please try again.');

interface Toast { text: string; kind: 'ok' | 'err' }

/**
 * The server is the source of truth. Every change is saved through the API, and the ticket the
 * server returns replaces the local copy. Nothing is shown as saved until the server confirms it.
 */
export default function InboxApp({ workspace }: { workspace: WorkspaceInfo }) {
  const { membershipId: meId, members, canWrite, canManage } = workspace;
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [load, setLoad] = useState<LoadState>('loading');
  const [loadError, setLoadError] = useState('');
  const [filters, setFilters] = useState<Filters>(INITIAL_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [pane, setPane] = useState<'list' | 'detail'>('list');
  const [toast, setToast] = useState<Toast | null>(null);
  const [cmd, setCmd] = useState<ComposerCommand>({ n: 0 });
  const [newOpen, setNewOpen] = useState(false);
  const [drafts, setDrafts] = useState<DraftStore>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const newTicketRef = useRef<HTMLButtonElement>(null);
  /** Index to fall back to when the selected ticket leaves the visible list. */
  const neighbor = useRef(0);

  const all = load === 'ok' ? tickets : NO_TICKETS;
  const view = VIEWS.find((v) => v.id === filters.view) ?? VIEWS[0];
  const visible = useMemo(() => {
    const now = Date.now();
    return all.filter((t) => matchesFilters(t, filters, now, meId));
  }, [all, filters, meId]);
  const current = visible.find((t) => t.id === selectedId);
  const counts = useMemo(() => {
    const now = Date.now();
    return Object.fromEntries(VIEWS.map((v) => [v.id, all.filter((t) => v.test(t, now, meId)).length])) as Record<ViewId, number>;
  }, [all, meId]);

  const say = (text: string, kind: Toast['kind'] = 'ok') => setToast({ text, kind });
  const patchFilters = (p: Partial<Filters>) => setFilters((f) => ({ ...f, ...p }));
  const clearFilters = () => patchFilters(CLEARED);
  const selectView = (v: ViewId) => patchFilters({ view: v, ...CLEARED });
  const leftView = (t: Ticket) => (matchesFilters(t, filters, Date.now(), meId) ? '' : ' It left this view.');
  const replaceTicket = (t: Ticket) =>
    setTickets((a) => (a.some((x) => x.id === t.id) ? a.map((x) => (x.id === t.id ? t : x)) : [t, ...a]));

  const openTicket = (id: string, goToDetail = true) => {
    setSelectedId(id);
    if (goToDetail) setPane('detail');
    const t = tickets.find((x) => x.id === id);
    if (t?.unread) {
      setTickets((a) => a.map((x) => (x.id === id ? { ...x, unread: false } : x)));
      if (canWrite) {
        void apiFetch(`/api/tickets/${encodeURIComponent(id)}`, { method: 'PATCH', json: { field: 'unread', value: false } }).catch(() => {});
      }
    }
  };

  const changeTicket = async (id: string, change: Change) => {
    if (busyId) return;
    neighbor.current = visible.findIndex((x) => x.id === id);
    setBusyId(id);
    try {
      const { ticket } = await apiFetch<{ ticket: Ticket }>(`/api/tickets/${encodeURIComponent(id)}`, {
        method: 'PATCH', json: { field: change.field, value: change.value },
      });
      replaceTicket(ticket);
      say(`${changeToast(change, members)}.${leftView(ticket)}`);
    } catch (e) {
      say(`Could not save the change. ${errMessage(e)}`, 'err');
    } finally {
      setBusyId(null);
    }
  };

  const sendTicketMessage = async (id: string, mode: ComposerMode, text: string): Promise<boolean> => {
    neighbor.current = visible.findIndex((x) => x.id === id);
    try {
      const { ticket, promoted } = await apiFetch<{ ticket: Ticket; promoted: boolean }>(
        `/api/tickets/${encodeURIComponent(id)}/messages`, { method: 'POST', json: { mode, text } },
      );
      replaceTicket(ticket);
      say(mode === 'note' ? 'Internal note saved.' : promoted ? `Reply saved. Ticket moved to open.${leftView(ticket)}` : 'Reply saved.');
      return true;
    } catch (e) {
      say(`Could not save your ${mode === 'note' ? 'note' : 'reply'}. Your text is still in the box. ${errMessage(e)}`, 'err');
      return false;
    }
  };

  const createNewTicket = async (input: NewTicketInput): Promise<string | null> => {
    try {
      const { ticket } = await apiFetch<{ ticket: Ticket }>('/api/tickets', { method: 'POST', json: input });
      replaceTicket(ticket);
      setFilters(INITIAL_FILTERS);
      setLoad('ok');
      setSelectedId(ticket.id);
      setPane('detail');
      setNewOpen(false);
      say(`Ticket ${ticket.id} created.`);
      return null;
    } catch (e) {
      return errMessage(e);
    }
  };

  const loadSampleData = async () => {
    try {
      await apiFetch('/api/workspace/sample-data', { method: 'POST' });
      setLoad('loading');
      say('Sample data loaded into your workspace.');
    } catch (e) {
      say(errMessage(e), 'err');
    }
  };

  const closeNewTicket = () => {
    setNewOpen(false);
    setTimeout(() => newTicketRef.current?.focus(), 0);
  };

  // Open the AI drawer by default on wide screens (client only, so server and client markup match).
  useEffect(() => { if (window.innerWidth > 1280) setAiOpen(true); }, []);

  useEffect(() => {
    if (load !== 'loading') return;
    const controller = new AbortController();
    (async () => {
      try {
        const data = await apiFetch<{ tickets: Ticket[] }>('/api/tickets', { signal: controller.signal });
        setTickets(data.tickets);
        setLoad(data.tickets.length ? 'ok' : 'empty');
      } catch (e) {
        if (controller.signal.aborted) return;
        setLoadError(e instanceof ApiRequestError ? e.message : "The ticket service didn't respond. Check your connection and try again.");
        setLoad('error');
      }
    })();
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), toast.kind === 'err' ? 6000 : 2400);
    return () => clearTimeout(id);
  }, [toast]);

  // Keep the selection inside the visible list: fall back to the neighboring ticket.
  useEffect(() => {
    if (visible.some((t) => t.id === selectedId)) { neighbor.current = 0; return; }
    if (visible.length) openTicket(visible[Math.min(neighbor.current, visible.length - 1)].id, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, selectedId]);

  // Keyboard shortcuts: j/k move, / search, r reply, n note, e resolve/reopen, i AI drawer, c new ticket.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (newOpen || /INPUT|TEXTAREA|SELECT/.test(el.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      const i = visible.findIndex((t) => t.id === selectedId);
      if (e.key === 'j' || e.key === 'k') {
        const n = visible[Math.max(0, Math.min(visible.length - 1, i + (e.key === 'j' ? 1 : -1)))];
        if (n) {
          openTicket(n.id, false);
          document.getElementById(`row-${n.id}`)?.scrollIntoView({ block: 'nearest' });
        }
      } else if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if ((e.key === 'r' || e.key === 'n') && canWrite) {
        e.preventDefault();
        setCmd((c) => ({ n: c.n + 1, mode: e.key === 'r' ? 'reply' : 'note' }));
      } else if (e.key === 'e' && current && canWrite) {
        void changeTicket(current.id, { field: 'status', value: current.status === 'resolved' ? 'open' : 'resolved' });
      } else if (e.key === 'i') {
        setAiOpen((a) => !a);
      } else if (e.key === 'c' && canWrite) {
        e.preventDefault();
        setNewOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const retry = () => setLoad('loading');
  const empty =
    load === 'loading' ? { icon: 'clock', title: 'Loading tickets', description: 'Conversations open here once the list has loaded.' } as const
    : load === 'error' ? { icon: 'alert', title: 'Tickets unavailable', description: loadError, actionLabel: 'Try again', onAction: retry } as const
    : load === 'empty' ? { icon: 'inbox', title: 'No ticket selected', description: 'There are no conversations yet.' } as const
    : { icon: 'inbox', title: 'No ticket selected', description: 'No tickets match the current view or filters.', actionLabel: 'Clear filters', onAction: clearFilters } as const;

  return (
    <div className={`app${pane === 'detail' ? ' pane-d' : ''}`}>
      <Sidebar workspace={workspace} view={filters.view} counts={counts} onSelectView={selectView} />
      <InboxList
        view={view} filters={filters} load={load} loadError={loadError} visible={visible} hasAnyTickets={all.length > 0}
        members={members} canWrite={canWrite} canManage={canManage} menu={<UserMenu workspace={workspace} placement="down" />}
        selectedId={selectedId} searchRef={searchRef} newTicketRef={newTicketRef}
        onFilters={patchFilters} onSelectView={selectView} onOpen={(id) => openTicket(id)}
        onClear={clearFilters} onRetry={retry} onNewTicket={() => setNewOpen(true)} onLoadSample={loadSampleData}
      />
      <main className="main">
        {current ? (
          <>
            <TicketDetail
              ticket={current} aiOpen={aiOpen} onToggleAi={() => setAiOpen((a) => !a)}
              onChange={changeTicket} onSend={sendTicketMessage} cmd={cmd}
              drafts={drafts} setDrafts={setDrafts} onBack={() => setPane('list')}
              members={members} canWrite={canWrite} busy={busyId === current.id}
            />
            <AIPanel
              ticket={current} open={aiOpen} onClose={() => setAiOpen(false)} agentName={workspace.user.name}
              onInsert={(text, add) => setCmd((c) => ({ n: c.n + 1, mode: 'reply', text, add }))}
            />
          </>
        ) : (
          <>
            <button className="btn back" style={{ margin: 12 }} onClick={() => setPane('list')}>
              <Icon name="back" size={14} />Back to tickets
            </button>
            <EmptyState {...empty} />
          </>
        )}
      </main>
      {newOpen && <NewTicketDialog onClose={closeNewTicket} onCreate={createNewTicket} />}
      {toast && <div className={`toast${toast.kind === 'err' ? ' err' : ''}`} role={toast.kind === 'err' ? 'alert' : 'status'}>{toast.text}</div>}
    </div>
  );
}
