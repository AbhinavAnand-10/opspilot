import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import InboxApp from '@/components/inbox/InboxApp';
import { getSessionUser } from '@/lib/session';
import { getWorkspaceInfo } from '@/lib/workspace';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const h = await headers();
  const user = await getSessionUser(h);
  if (!user) redirect('/login');
  const workspace = await getWorkspaceInfo(user, h);
  return <InboxApp workspace={workspace} />;
}
