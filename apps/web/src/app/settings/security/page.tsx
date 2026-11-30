import { redirect } from 'next/navigation';
import { getServerAccessContext } from '@/lib/server-api';
import { CustomerSecuritySettings } from './customer-security-settings';

export const dynamic = 'force-dynamic';

export default async function CustomerSecurityPage() {
  const access = await getServerAccessContext();
  if (!access) {
    redirect('/login');
  }

  if (access.principalType === 'admin') {
    redirect('/admin');
  }

  return <CustomerSecuritySettings initialUser={access.user} />;
}
