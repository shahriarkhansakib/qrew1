import { ArrowLeft, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { OfficeWorkspace } from '@/app/dashboard/tenants/[tenantId]/offices/[officeId]/office-workspace';
import {
  getServerMyOffices,
  getServerOfficeDetail,
  getServerTenantPortalAccessContext,
  getServerTenantPortalSummary,
} from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export default async function TenantSubplatformOfficePage(props: {
  params: Promise<{ tenantSlug: string; officeId: string }>;
}) {
  const { tenantSlug, officeId } = await props.params;
  const summary = await getServerTenantPortalSummary(tenantSlug);
  if (!summary) {
    notFound();
  }

  const portalCtx = await getServerTenantPortalAccessContext(summary.slug);
  if (!portalCtx) {
    redirect(`/t/${summary.slug}/login`);
  }

  const [office, accessibleOffices] = await Promise.all([
    getServerOfficeDetail(portalCtx.tenant.id, officeId),
    getServerMyOffices(portalCtx.tenant.id),
  ]);

  if (!office) {
    const backHref =
      portalCtx.entryScope === 'tenant'
        ? `/t/${portalCtx.tenant.slug}/dashboard`
        : portalCtx.defaultRedirectPath;

    return (
      <main
        data-workspace="office"
        className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]"
      >
        <section
          data-testid="office-access-denied"
          className="qrew-card-surface w-full max-w-md space-y-4 p-8 text-center"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger)]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-[var(--text-primary)]">Office Access Restricted</h1>
          <p className="text-[13px] leading-relaxed text-[var(--text-muted)]">
            This office does not exist in {portalCtx.tenant.name}, has been archived, or your
            membership does not grant access to this office scope.
          </p>
          <div className="pt-2">
            <Link href={backHref} className="qrew-btn-primary">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to {portalCtx.tenant.name}</span>
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <OfficeWorkspace
      initialUser={{
        id: portalCtx.membership.userId,
        name: portalCtx.membership.name,
        email: portalCtx.membership.email,
      }}
      initialOffice={office}
      accessibleOffices={accessibleOffices}
      portalSlug={portalCtx.tenant.slug}
      actorKind={portalCtx.actorKind}
      canReturnToUniversalHub={portalCtx.canReturnToUniversalHub}
      hasTenantWorkspaceAccess={portalCtx.entryScope === 'tenant'}
    />
  );
}
