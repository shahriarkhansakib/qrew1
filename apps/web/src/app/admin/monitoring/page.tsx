import { redirect } from 'next/navigation';
import {
  getServerAccessContext,
  getServerHealth,
  getServerPlatformAdmins,
  getServerPlatformAuditLogs,
  getServerPlatformStatus,
  getServerPlatformTenants,
} from '@/lib/server-api';
import { AdminMfaGate } from '../admin-mfa-gate';
import { PlatformMonitoringPanel } from './platform-monitoring-panel';

export const dynamic = 'force-dynamic';

export default async function PlatformMonitoringPage() {
  const access = await getServerAccessContext();
  if (!access) {
    redirect('/login');
  }

  if (access.principalType !== 'admin') {
    redirect(access.entryScope === 'office' ? access.defaultRedirectPath : '/dashboard/monitoring');
  }

  if (access.mfaRequired) {
    return <AdminMfaGate user={access.user} roleKey={access.platformRoleKey ?? 'platform_admin'} />;
  }

  const [health, status, admins, tenants, auditLogs] = await Promise.all([
    getServerHealth(),
    getServerPlatformStatus(),
    getServerPlatformAdmins(),
    getServerPlatformTenants(),
    getServerPlatformAuditLogs(),
  ]);

  return (
    <PlatformMonitoringPanel
      initialUser={access.user}
      initialHealth={health}
      initialStatus={status}
      initialAdmins={admins}
      initialTenants={tenants}
      initialAuditLogs={auditLogs}
      initialRequirePlatformMfa={access.requirePlatformMfa}
      roleKey={access.platformRoleKey ?? 'platform_admin'}
    />
  );
}
