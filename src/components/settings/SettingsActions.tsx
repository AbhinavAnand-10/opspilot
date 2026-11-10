'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { apiFetch, ApiRequestError } from '@/lib/api-client';

export function SampleDataButton() {
  const router = useRouter();
  const [state, setState] = useState<{ busy: boolean; msg: string; err: boolean }>({ busy: false, msg: '', err: false });
  async function run() {
    setState({ busy: true, msg: '', err: false });
    try {
      await apiFetch('/api/workspace/sample-data', { method: 'POST' });
      router.push('/');
    } catch (e) {
      setState({ busy: false, msg: e instanceof ApiRequestError ? e.message : 'Could not load sample data.', err: true });
    }
  }
  return (
    <div>
      <button className="btn" onClick={run} disabled={state.busy} aria-busy={state.busy}>{state.busy ? 'Loading…' : 'Load sample data'}</button>
      {state.msg && <p className={state.err ? 'err' : 'muted'} role={state.err ? 'alert' : 'status'}>{state.msg}</p>}
    </div>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn" disabled={busy}
      onClick={async () => {
        setBusy(true);
        try { await authClient.signOut(); } finally { router.replace('/login'); router.refresh(); }
      }}
    >
      {busy ? 'Signing out…' : 'Sign out'}
    </button>
  );
}
