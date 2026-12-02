import { notFound } from 'next/navigation';
import { getServerTenantPortalSummary } from '@/lib/server-api';
import { ForgotPasswordForm } from './forgot-password-form';

export const dynamic = 'force-dynamic';

export default async function TenantForgotPasswordPage(props: {
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await props.params;
  const summary = await getServerTenantPortalSummary(tenantSlug);
  if (!summary) {
    notFound();
  }

  return <ForgotPasswordForm tenant={summary} />;
}
