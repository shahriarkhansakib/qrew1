import { getServerAccessContext } from '@/lib/server-api';
import { AcceptInvitationClient } from './accept-invitation-client';

export const dynamic = 'force-dynamic';

export default async function AcceptInvitationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const [params, access] = await Promise.all([searchParams, getServerAccessContext()]);
  return (
    <AcceptInvitationClient
      token={typeof params.token === 'string' ? params.token : ''}
      currentUser={access?.user ?? null}
    />
  );
}
