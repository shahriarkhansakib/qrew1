import { notFound } from 'next/navigation';
import { getServerTenantPortalSummary } from '@/lib/server-api';
import { ResetPasswordForm } from './reset-password-form';

export const dynamic = 'force-dynamic';

export default async function TenantResetPasswordPage(props: {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ tenantSlug }, params] = await Promise.all([props.params, props.searchParams]);
  const summary = await getServerTenantPortalSummary(tenantSlug);
  if (!summary) {
    notFound();
  }

  return (
    <ResetPasswordForm
      tenant={summary}
      token={typeof params.token === 'string' ? params.token : ''}
    />
  );
}
