import { ArrowLeft, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  getServerAccessContext,
  getServerMyOffices,
  getServerOfficeDetail,
} from '@/lib/server-api';
import { OfficeWorkspace } from './office-workspace';

export const dynamic = 'force-dynamic';

export default async function OfficeWorkspacePage(props: {
  params: Promise<{ tenantId: string; officeId: string }>;
}) {
  const access = await getServerAccessContext();
  if (!access) {
    redirect('/login');
  }

  if (access.principalType === 'admin') {
    redirect('/admin');
  }

  const { tenantId, officeId } = await props.params;
  const [office, accessibleOffices] = await Promise.all([
    getServerOfficeDetail(tenantId, officeId),
    getServerMyOffices(tenantId),
  ]);

  if (!office) {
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
            This office does not exist, has been archived, or your current membership does not grant
            access to this office scope.
          </p>
          <div className="pt-2">
            <Link href="/dashboard" className="qrew-btn-primary">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Tenant Scope</span>
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <OfficeWorkspace
      initialUser={access.user}
      initialOffice={office}
      accessibleOffices={accessibleOffices}
    />
  );
}
