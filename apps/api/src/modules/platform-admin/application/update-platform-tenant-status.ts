import type { AuditLogPort } from '../../../shared/audit.js';
import { NotFoundError } from '../../../shared/errors.js';
import type { UnitOfWorkPort } from '../../../shared/unit-of-work.js';
import type { AuthorizationDecision, TenantId } from '../../authz/index.js';
import type { PlatformTenantOversightPort } from '../domain/oversight.js';

export class UpdatePlatformTenantStatusUseCase {
  constructor(
    private readonly tenantOversight: PlatformTenantOversightPort,
    private readonly unitOfWork: UnitOfWorkPort,
    private readonly auditLog: AuditLogPort,
  ) {}

  async execute(input: {
    readonly decision: AuthorizationDecision<{ readonly kind: 'platform' }>;
    readonly tenantId: TenantId;
    readonly status: 'active' | 'suspended';
    readonly reason?: string;
  }): Promise<{
    readonly id: TenantId;
    readonly name: string;
    readonly slug: string;
    readonly status: 'active' | 'suspended';
    readonly createdAt: Date;
  }> {
    return this.unitOfWork.execute(async (tx) => {
      const existing = await this.tenantOversight.findTenantById(input.tenantId, tx);
      if (!existing) {
        throw new NotFoundError('TENANT_NOT_FOUND', 'Tenant not found');
      }

      const updated = await this.tenantOversight.updateTenantStatus(
        { tenantId: existing.id, status: input.status },
        tx,
      );

      await this.auditLog.record(
        {
          actorUserId: input.decision.actorUserId,
          tenantId: existing.id,
          scopeType: 'platform',
          action: 'platform.tenant_status_updated',
          targetType: 'tenant',
          targetId: existing.id,
          metadata: {
            previousStatus: existing.status,
            newStatus: updated.status,
            ...(input.reason ? { reason: input.reason } : {}),
          },
        },
        tx,
      );

      return updated;
    });
  }
}
