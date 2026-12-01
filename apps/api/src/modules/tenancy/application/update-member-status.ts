import type { AuditLogPort } from '../../../shared/audit.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../../../shared/errors.js';
import type { UnitOfWorkPort } from '../../../shared/unit-of-work.js';
import type { AuthorizationDecision, AuthzRepositoryPort, TenantId } from '../../authz/index.js';
import type { TenancyRepositoryPort, TenantMembershipRecord } from '../domain/tenancy.js';

export class UpdateMemberStatusUseCase {
  constructor(
    private readonly tenancyRepo: TenancyRepositoryPort,
    private readonly authzRepo: AuthzRepositoryPort,
    private readonly unitOfWork: UnitOfWorkPort,
    private readonly auditLog: AuditLogPort,
  ) {}

  async execute(input: {
    readonly decision: AuthorizationDecision<{
      readonly kind: 'tenant';
      readonly tenantId: TenantId;
    }>;
    readonly membershipId: string;
    readonly status: 'active' | 'suspended' | 'revoked';
  }): Promise<TenantMembershipRecord> {
    const tenantId = input.decision.scope.tenantId;

    return this.unitOfWork.execute(async (tx) => {
      const tenant = await this.tenancyRepo.lockTenantForUpdate(tenantId, tx);
      if (!tenant) {
        throw new NotFoundError('TENANT_NOT_FOUND', 'Tenant not found');
      }

      const systemRoles = await this.authzRepo.ensureSystemRolesSeeded(tx);
      const membership = await this.tenancyRepo.findMembershipById(
        tenantId,
        input.membershipId,
        tx,
      );
      if (!membership) {
        throw new NotFoundError('MEMBERSHIP_NOT_FOUND', 'Tenant membership not found');
      }

      if (membership.roleId === systemRoles.tenant_owner) {
        if (input.decision.roleKey !== 'tenant_owner') {
          throw new ForbiddenError(
            'OWNER_PROTECTION_DENIED',
            'Only a Tenant Owner can update a Tenant Owner membership status',
          );
        }
        if (membership.status === 'active' && input.status !== 'active') {
          const activeOwnerCount = await this.tenancyRepo.countActiveMembershipsWithRole(
            tenantId,
            systemRoles.tenant_owner,
            tx,
          );
          if (activeOwnerCount <= 1) {
            throw new ConflictError(
              'LAST_OWNER_PROTECTED',
              'Tenant must retain at least one active Tenant Owner',
            );
          }
        }
      }

      const updated = await this.tenancyRepo.updateMembershipStatus(
        {
          tenantId,
          membershipId: membership.id,
          status: input.status,
        },
        tx,
      );

      await this.auditLog.record(
        {
          actorUserId: input.decision.actorUserId,
          tenantId,
          scopeType: 'tenant',
          action: 'membership.status_updated',
          targetType: 'tenant_membership',
          targetId: updated.id,
          metadata: {
            actorKind: input.decision.actorKind,
            actorMembershipId: input.decision.actorMembershipId,
            actorEmail: input.decision.actorEmail,
            actorName: input.decision.actorName,
            targetUserId: updated.userId,
            targetEmail: updated.email,
            previousStatus: membership.status,
            newStatus: updated.status,
          },
        },
        tx,
      );

      return updated;
    });
  }
}
