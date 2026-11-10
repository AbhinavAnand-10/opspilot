import { VIEWS } from '@/lib/constants';
import { cap } from '@/lib/format';
import type { ViewId, WorkspaceInfo } from '@/lib/types';
import { Icon } from '../ui/Icon';
import { UserMenu } from '../shell/UserMenu';

export function Sidebar({ workspace, view, counts, onSelectView }: {
  workspace: WorkspaceInfo;
  view: ViewId;
  counts: Record<ViewId, number>;
  onSelectView: (v: ViewId) => void;
}) {
  return (
    <aside className="side" aria-label="Navigation">
      <div className="brand">
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="var(--ac)" />
          <path d="M7 16l5-8 5 8" stroke="var(--onac)" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="lbl">OpsPilot</span>
      </div>
      <div className="ws lbl" title={workspace.org.name}>
        <b>{workspace.org.name}</b>
        <span className="muted sm">{cap(workspace.role.toLowerCase())}</span>
      </div>
      <nav aria-label="Saved views">
        <div className="sec lbl">Saved views</div>
        {VIEWS.map((v) => (
          <button key={v.id} className="nav" title={v.label} aria-current={view === v.id} onClick={() => onSelectView(v.id)}>
            <Icon name={v.icon} />
            <span className="lbl">{v.label}</span>
            <span className="cnt">{counts[v.id]}</span>
          </button>
        ))}
      </nav>
      <div className="sidefoot"><UserMenu workspace={workspace} placement="up" /></div>
    </aside>
  );
}
