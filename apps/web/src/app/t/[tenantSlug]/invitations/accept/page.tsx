import { notFound } from 'next/navigation';
import { getServerInvitationPreview, getServerTenantPortalSummary } from '@/lib/server-api';
import { AcceptTenantInvitationClient } from './accept-tenant-invitation-client';

export const dynamic = 'force-dynamic';

export default async function AcceptTenantInvitationPage(props: {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ tenantSlug }, query] = await Promise.all([props.params, props.searchParams]);
  const summary = await getServerTenantPortalSummary(tenantSlug);
  if (!summary) {
    notFound();
  }

  const token = typeof query.token === 'string' ? query.token : '';
  const preview = token ? await getServerInvitationPreview(summary.slug, token) : null;

  return <AcceptTenantInvitationClient tenant={summary} token={token} preview={preview} />;
}
