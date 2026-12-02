import { notFound, redirect } from 'next/navigation';
import { getServerTenantPortalAccessContext, getServerTenantPortalSummary } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export default async function TenantPortalIndexPage(props: {
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await props.params;
  const summary = await getServerTenantPortalSummary(tenantSlug);
  if (!summary) {
    notFound();
  }

  const portalCtx = await getServerTenantPortalAccessContext(summary.slug);
  if (!portalCtx) {
    redirect(`/t/${summary.slug}/login`);
  }

  redirect(portalCtx.defaultRedirectPath);
}
