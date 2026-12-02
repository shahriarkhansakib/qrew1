import { notFound, redirect } from 'next/navigation';
import { TenantMonitoringPanel } from '@/app/dashboard/monitoring/tenant-monitoring-panel';
import { getServerTenantPortalAccessContext, getServerTenantPortalSummary } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export default async function TenantSubplatformMonitoringPage(props: {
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

  if (portalCtx.entryScope === 'office' && portalCtx.defaultOfficeId) {
    redirect(portalCtx.defaultRedirectPath);
  }

  return (
    <TenantMonitoringPanel
      initialUser={{
        id: portalCtx.membership.userId,
        name: portalCtx.membership.name,
        email: portalCtx.membership.email,
      }}
      initialTenants={[portalCtx.tenant]}
      portalSlug={portalCtx.tenant.slug}
      actorKind={portalCtx.actorKind}
      canReturnToUniversalHub={portalCtx.canReturnToUniversalHub}
    />
  );
}
