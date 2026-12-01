import { redirect } from 'next/navigation';
import {
  getServerAccessContext,
  getServerPlatformAdmins,
  getServerPlatformStatus,
  getServerPlatformTenants,
} from '@/lib/server-api';
import { AdminMfaGate } from './admin-mfa-gate';
import { PlatformAdminPanel } from './platform-admin-panel';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const access = await getServerAccessContext();
  if (!access) {
    redirect('/login');
  }

  if (access.principalType !== 'admin') {
    redirect(access.defaultRedirectPath);
  }

  if (access.mfaRequired) {
    return <AdminMfaGate user={access.user} roleKey={access.platformRoleKey ?? 'platform_admin'} />;
  }

  const [status, admins, tenants] = await Promise.all([
    getServerPlatformStatus(),
    getServerPlatformAdmins(),
    getServerPlatformTenants(),
  ]);

  return (
    <PlatformAdminPanel
      initialUser={access.user}
      initialStatus={status}
      initialAdmins={admins}
      initialTenants={tenants}
      initialRequirePlatformMfa={access.requirePlatformMfa}
      roleKey={access.platformRoleKey ?? 'platform_admin'}
    />
  );
}
