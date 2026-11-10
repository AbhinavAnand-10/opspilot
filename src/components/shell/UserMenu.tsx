'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { apiFetch } from '@/lib/api-client';
import { cap } from '@/lib/format';
import type { WorkspaceInfo } from '@/lib/types';
import { Icon } from '../ui/Icon';
import { Avatar } from '../ui/primitives';

/** Account and workspace menu: switch workspace, open settings, sign out. */
export function UserMenu({ workspace, placement = 'up' }: { workspace: WorkspaceInfo; placement?: 'up' | 'down' }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    root.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus();
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  async function signOut() {
    setBusy(true);
    try {
      await authClient.signOut();
    } finally {
      router.replace('/login');
      router.refresh();
    }
  }

  async function switchTo(slug: string) {
    setBusy(true);
    try {
      await apiFetch('/api/workspace/switch', { method: 'POST', json: { slug } });
      window.location.assign('/');
    } catch {
      setBusy(false);
    }
  }

  return (
    <div className="umenu" ref={root}>
      <button ref={trigger} className="umenu-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Avatar name={workspace.user.name} />
        <span className="lbl umenu-name">{workspace.user.name}</span>
        <span className="lbl"><Icon name="chevron" size={14} /></span>
      </button>
      {open && (
        <div className={`umenu-pop ${placement}`} role="menu" aria-label="Account menu">
          <div className="umenu-head">
            <b>{workspace.user.name}</b>
            <span className="muted sm">{workspace.user.email}</span>
            <span className="muted sm">{workspace.org.name} · {cap(workspace.role.toLowerCase())}</span>
          </div>
          {workspace.workspaces.length > 1 && (
            <div role="group" aria-label="Switch workspace">
              <div className="sec">Workspaces</div>
              {workspace.workspaces.map((w) => (
                <button key={w.slug} role="menuitem" className="umenu-item" disabled={busy || w.slug === workspace.org.slug} onClick={() => switchTo(w.slug)}>
                  {w.name}{w.slug === workspace.org.slug && <span className="muted sm"> (current)</span>}
                </button>
              ))}
            </div>
          )}
          <Link role="menuitem" className="umenu-item" href="/settings"><Icon name="settings" size={15} />Settings</Link>
          <button role="menuitem" className="umenu-item" disabled={busy} onClick={signOut}><Icon name="logout" size={15} />Sign out</button>
        </div>
      )}
    </div>
  );
}
