import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SampleDataButton, SignOutButton } from '@/components/settings/SettingsActions';
import { cap } from '@/lib/format';
import { getSessionUser } from '@/lib/session';
import { getWorkspaceInfo } from '@/lib/workspace';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const h = await headers();
  const user = await getSessionUser(h);
  if (!user) redirect('/login?next=%2Fsettings');
  const ws = await getWorkspaceInfo(user, h);
  const role = (r: string) => cap(r.toLowerCase());

  return (
    <main className="settings">
      <Link href="/" className="muted">&larr; Back to inbox</Link>
      <h1>Settings</h1>

      <section aria-labelledby="s-account">
        <h2 id="s-account">Account</h2>
        <dl><dt>Name</dt><dd>{ws.user.name}</dd><dt>Email</dt><dd>{ws.user.email}</dd></dl>
        <SignOutButton />
      </section>

      <section aria-labelledby="s-ws">
        <h2 id="s-ws">Workspace</h2>
        <dl><dt>Name</dt><dd>{ws.org.name}</dd><dt>Your role</dt><dd>{role(ws.role)}</dd></dl>
        <h3>Members</h3>
        <ul className="members">
          {ws.members.map((m) => <li key={m.membershipId}><span>{m.name}</span><span className="muted">{role(m.role)}</span></li>)}
        </ul>
        <p className="muted sm">Inviting teammates is not available yet. Each new account starts with its own workspace.</p>
      </section>

      {ws.canManage && (
        <section aria-labelledby="s-sample">
          <h2 id="s-sample">Sample data</h2>
          <p className="muted">Adds example tickets to this workspace so you can explore the inbox. Only works while the workspace has no tickets.</p>
          <SampleDataButton />
        </section>
      )}
    </main>
  );
}
