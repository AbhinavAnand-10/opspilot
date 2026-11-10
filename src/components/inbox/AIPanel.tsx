import { useEffect, useState } from 'react';
import { ago } from '@/lib/format';
import { buildDraft, getInsight } from '@/lib/ai-mock';
import { KB } from '@/lib/mock-data';
import type { Ticket, Tone } from '@/lib/types';
import { useDelay } from '@/hooks/useDelay';
import { Icon } from '../ui/Icon';
import { EmptyState, Select } from '../ui/primitives';

type Tab = 'sum' | 'kb' | 'dr';
const TABS: readonly (readonly [Tab, string])[] = [['sum', 'Summary'], ['kb', 'Knowledge'], ['dr', 'Draft']];
const TONES: readonly Tone[] = ['Friendly', 'Concise', 'Formal'];

function Skeleton() {
  return <>{[90, 100, 70].map((w) => <div key={w} className="sk" style={{ width: `${w}%` }} />)}</>;
}

/** Everything in this panel is scripted demo content. No model or document search is called. */
export function AIPanel({ ticket: t, open, onClose, onInsert, agentName }: {
  ticket: Ticket; open: boolean; onClose: () => void; onInsert: (text: string, add: boolean) => void; agentName: string;
}) {
  const insight = getInsight(t);
  const [tab, setTab] = useState<Tab>('sum');
  const [tone, setTone] = useState<Tone>('Friendly');
  const [gen, setGen] = useState<0 | 1 | 2>(0); // 0 idle, 1 generating, 2 ready
  const ready = useDelay(t.id + tab, 600);

  useEffect(() => { setGen(0); }, [t.id]);
  useEffect(() => {
    if (gen !== 1) return;
    const id = setTimeout(() => setGen(2), 1000);
    return () => clearTimeout(id);
  }, [gen]);

  const text = buildDraft(t, tone, agentName);
  const lastAt = t.messages[t.messages.length - 1].at;

  return (
    <aside className={`drawer${open ? ' open' : ''}`} aria-label="AI assistant" aria-hidden={!open}>
      <div className="dr-h">
        <Icon name="spark" />AI assistant<span className="sp" />
        <button className="btn sm2" onClick={onClose} aria-label="Close AI assistant"><Icon name="x" size={14} /></button>
      </div>
      <div className="tabs" role="tablist">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      <div className="dr-b">
        {tab === 'sum' && (ready ? (
          <>
            <h4>Conversation summary</h4><p>{insight.summary}</p>
            <h4>Suggested next steps</h4><ul>{insight.steps.map((s) => <li key={s}>{s}</li>)}</ul>
            <h4>Activity</h4>
            <p className="muted">{t.messages.filter((m) => m.kind !== 'event').length} messages, last update {ago(lastAt)}.</p>
          </>
        ) : <Skeleton />)}
        {tab === 'kb' && (!ready ? <Skeleton /> : insight.kbIds.length ? (
          <>
            {insight.kbIds.map((id) => {
              const a = KB[id];
              return (
                <div className="kb" key={id}>
                  <b>{a.title}</b>
                  <span className="sm faint">{a.category}</span>
                  <span className="muted">{a.excerpt}</span>
                  <span>
                    <button className="btn sm2" onClick={() => onInsert(`See "${a.title}": https://help.opspilot.example/${id}`, true)}>
                      <Icon name="book" size={14} />Insert link
                    </button>
                  </span>
                </div>
              );
            })}
          </>
        ) : <EmptyState icon="book" title="No strong matches" description="Nothing in the knowledge base fits this conversation yet." />)}
        {tab === 'dr' && (gen === 0 ? (
          <EmptyState icon="spark" title="Draft a reply" description="Generate a draft you can edit before sending." actionLabel="Generate draft" onAction={() => setGen(1)} />
        ) : gen === 1 ? <Skeleton /> : (
          <>
            <Select label="Tone" value={tone} options={TONES.map((x) => [x, x] as const)} onChange={(v) => { setTone(v as Tone); setGen(1); }} />
            <div className="draft">{text}</div>
            {insight.kbIds.length > 0 && <span className="sm muted">Based on {insight.kbIds.map((id) => KB[id].title).join(', ')}</span>}
            <span className="sm muted">This draft is not checked against billing, logs, or account data. Verify the facts before sending.</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn pri" onClick={() => onInsert(text, false)}>Insert into reply</button>
              <button className="btn" onClick={() => setGen(1)}>Regenerate</button>
            </div>
          </>
        ))}
      </div>
      <div className="fine">Prototype only: this is scripted sample output. No AI model or document search is connected.</div>
    </aside>
  );
}
