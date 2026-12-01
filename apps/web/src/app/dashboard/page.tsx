import { redirect } from 'next/navigation';
import { getServerAccessContext, getServerTenants } from '@/lib/server-api';
import { UniversalHub } from './universal-hub';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const access = await getServerAccessContext();
  if (!access) {
    redirect('/login');
  }

  if (access.principalType === 'admin') {
    redirect('/admin');
  }

  const tenants = await getServerTenants();

  return <UniversalHub initialUser={access.user} initialTenants={tenants} />;
}
