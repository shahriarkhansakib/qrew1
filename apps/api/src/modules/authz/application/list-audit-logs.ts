import type { AuthUserLookupPort, UserId } from '../../authn/index.js';
import type {
  AuditLogRecord,
  AuthorizationDecision,
  AuthzRepositoryPort,
  OfficeId,
  TenantId,
} from '../domain/policy.js';

export interface EnrichedAuditLogItem {
  readonly id: string;
  readonly actorUserId: UserId | null;
  readonly actorEmail: string | null;
  readonly actorName: string | null;
  readonly tenantId: TenantId | null;
  readonly officeId: OfficeId | null;
  readonly scopeType: 'authn' | 'platform' | 'tenant' | 'office';
  readonly action: string;
  readonly targetType: string;
  readonly targetId: string;
  readonly metadata: Record<string, unknown>;
  readonly createdAt: Date;
}

async function enrichAuditLogs(
  records: readonly AuditLogRecord[],
  userDirectory: AuthUserLookupPort,
): Promise<readonly EnrichedAuditLogItem[]> {
  const actorIds = [
    ...new Set(records.map((r) => r.actorUserId).filter((id): id is UserId => id !== null)),
  ];
  const usersById = await userDirectory.findByIds(actorIds);

  return records.map((record) => {
    const actor = record.actorUserId ? usersById.get(record.actorUserId) : undefined;
    const metadataEmail =
      typeof record.metadata.actorEmail === 'string' ? record.metadata.actorEmail : null;
    const metadataName =
      typeof record.metadata.actorName === 'string' ? record.metadata.actorName : null;
    return {
      ...record,
      actorEmail: actor?.email ?? metadataEmail,
      actorName: actor?.name ?? metadataName,
    };
  });
}

export class ListTenantAuditLogsUseCase {
  constructor(
    private readonly authzRepo: AuthzRepositoryPort,
    private readonly userDirectory: AuthUserLookupPort,
  ) {}

  async execute(input: {
    readonly decision: AuthorizationDecision<{
      readonly kind: 'tenant';
      readonly tenantId: TenantId;
    }>;
    readonly scopeType?: 'tenant' | 'office';
    readonly action?: string;
    readonly limit?: number;
  }): Promise<readonly EnrichedAuditLogItem[]> {
    const records = await this.authzRepo.listAuditLogs({
      tenantId: input.decision.scope.tenantId,
      scopeType: input.scopeType,
      action: input.action?.trim() || undefined,
      limit: input.limit,
    });
    // Ensure platform/authn internal events never surface on tenant audit endpoints
    const tenantScoped = records.filter(
      (r) => r.scopeType === 'tenant' || r.scopeType === 'office',
    );
    return enrichAuditLogs(tenantScoped, this.userDirectory);
  }
}

export class ListOfficeAuditLogsUseCase {
  constructor(
    private readonly authzRepo: AuthzRepositoryPort,
    private readonly userDirectory: AuthUserLookupPort,
  ) {}

  async execute(input: {
    readonly decision: AuthorizationDecision<{
      readonly kind: 'office';
      readonly tenantId: TenantId;
      readonly officeId: OfficeId;
    }>;
    readonly action?: string;
    readonly limit?: number;
  }): Promise<readonly EnrichedAuditLogItem[]> {
    const { tenantId, officeId } = input.decision.scope;
    const records = await this.authzRepo.listAuditLogs({
      tenantId,
      officeId,
      scopeType: 'office',
      action: input.action?.trim() || undefined,
      limit: input.limit,
    });
    // Defense in depth: guarantee only office-scoped events for this exact office are returned
    const officeScoped = records.filter(
      (r) => r.scopeType === 'office' && r.tenantId === tenantId && r.officeId === officeId,
    );
    return enrichAuditLogs(officeScoped, this.userDirectory);
  }
}

export class ListPlatformAuditLogsUseCase {
  constructor(
    private readonly authzRepo: AuthzRepositoryPort,
    private readonly userDirectory: AuthUserLookupPort,
  ) {}

  async execute(input: {
    readonly decision: AuthorizationDecision<{ readonly kind: 'platform' }>;
    readonly scopeType?: 'authn' | 'platform' | 'tenant' | 'office';
    readonly action?: string;
    readonly limit?: number;
  }): Promise<readonly EnrichedAuditLogItem[]> {
    const records = await this.authzRepo.listAuditLogs({
      scopeType: input.scopeType,
      action: input.action?.trim() || undefined,
      limit: input.limit,
    });
    return enrichAuditLogs(records, this.userDirectory);
  }
}
