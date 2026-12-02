import { redirect } from 'next/navigation';
import { getServerAccessContext, getServerTenants } from '@/lib/server-api';
import { TenantMonitoringPanel } from './tenant-monitoring-panel';

export const dynamic = 'force-dynamic';

export default async function TenantMonitoringPage() {
  const access = await getServerAccessContext();
  if (!access) {
    redirect('/login');
  }

  if (access.principalType === 'admin') {
    redirect('/admin/monitoring');
  }

  const tenants = await getServerTenants();

  return <TenantMonitoringPanel initialUser={access.user} initialTenants={tenants} />;
}
