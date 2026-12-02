import { notFound, redirect } from 'next/navigation';
import { getServerTenantPortalAccessContext, getServerTenantPortalSummary } from '@/lib/server-api';
import { TenantLoginForm } from './tenant-login-form';

export const dynamic = 'force-dynamic';

export default async function TenantLoginPage(props: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await props.params;
  const summary = await getServerTenantPortalSummary(tenantSlug);
  if (!summary) {
    notFound();
  }

  const portalCtx = await getServerTenantPortalAccessContext(summary.slug);
  if (portalCtx) {
    redirect(portalCtx.defaultRedirectPath);
  }

  const showDemoCredentials =
    process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === 'true';

  return <TenantLoginForm tenant={summary} showDemoCredentials={showDemoCredentials} />;
}
