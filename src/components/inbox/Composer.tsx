import { useEffect, useRef, useState, type Dispatch, type KeyboardEvent, type SetStateAction } from 'react';
import { draftKey } from '@/lib/ticket-logic';
import type { ComposerCommand, ComposerMode, DraftStore, Ticket } from '@/lib/types';
import { Icon } from '../ui/Icon';

const TABS: readonly (readonly [ComposerMode, string])[] = [['reply', 'Reply to customer'], ['note', 'Internal note']];

interface Props {
  ticket: Ticket;
  cmd: ComposerCommand;
  drafts: DraftStore;
  setDrafts: Dispatch<SetStateAction<DraftStore>>;
  /** Resolves true when the server saved the message. The draft is cleared only then. */
  onSend: (ticketId: string, mode: ComposerMode, text: string) => Promise<boolean>;
  canWrite: boolean;
}

/**
 * Unsent text lives in `drafts` (owned by the parent), keyed by ticket and mode, so switching
 * tickets never loses a draft. If a save fails, the text stays in the box so nothing is lost.
 */
export function Composer({ ticket: t, cmd, drafts, setDrafts, onSend, canWrite }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const seen = useRef(cmd.n);
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const mode: ComposerMode = drafts[draftKey(t.id, 'mode')] === 'note' ? 'note' : 'reply';
  const text = drafts[draftKey(t.id, mode)] ?? '';
  const put = (m: ComposerMode, v: string) => setDrafts((p) => ({ ...p, [draftKey(t.id, m)]: v }));
  const setMode = (m: ComposerMode) => setDrafts((p) => ({ ...p, [draftKey(t.id, 'mode')]: m }));

  useEffect(() => {
    if (cmd.n === seen.current) return;
    seen.current = cmd.n;
    if (cmd.mode) setMode(cmd.mode);
    if (cmd.text !== undefined) {
      const incoming = cmd.text;
      setDrafts((p) => {
        const k = draftKey(t.id, 'reply');
        const old = p[k] ?? '';
        return { ...p, [k]: cmd.add && old ? `${old}\n\n${incoming}` : incoming };
      });
    }
    setTimeout(() => ref.current?.focus(), 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cmd.n]);

  const note = mode === 'note';
  const submit = async () => {
    if (!canWrite || sending.current || !text.trim()) return;
    sending.current = true; // blocks double-clicks and key repeat from sending the message twice
    setBusy(true);
    const sentMode = mode;
    try {
      const saved = await onSend(t.id, sentMode, text.trim());
      if (saved) put(sentMode, '');
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      void submit();
    }
  };

  return (
    <div className="comp">
      <div className={`cbox${note ? ' note' : ''}`}>
        <div className="tabs" role="tablist">
          {TABS.map(([k, l]) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => { setMode(k); ref.current?.focus(); }}>{l}</button>
          ))}
          <span className="sp" />
          <span className="sm muted" style={{ paddingRight: 6 }}>{note ? 'Only your team can see this' : `To ${t.customer.email}`}</span>
        </div>
        <textarea
          ref={ref}
          className="ta"
          aria-label={note ? 'Internal note' : 'Reply to customer'}
          placeholder={!canWrite ? 'Your role is read-only' : note ? 'Write a note for your team' : `Write a reply to ${t.customer.name.split(' ')[0]}`}
          value={text}
          disabled={!canWrite}
          onChange={(e) => put(mode, e.target.value)}
          onKeyDown={onKeyDown}
        />
        <div className="cfoot">
          <span className="sm muted">{canWrite ? 'Ctrl+Enter to send' : 'Read-only access'}</span>
          <span className="sp" />
          <button className="btn" disabled={!text || busy || !canWrite} onClick={() => put(mode, '')}>Discard</button>
          <button className="btn pri" disabled={!text.trim() || busy || !canWrite} aria-busy={busy} onClick={() => void submit()}>
            <Icon name="send" size={14} />{busy ? 'Saving…' : note ? 'Add note' : 'Send reply'}
          </button>
        </div>
      </div>
    </div>
  );
}
