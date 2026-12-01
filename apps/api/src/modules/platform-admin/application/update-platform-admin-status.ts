import type { AuditLogPort } from '../../../shared/audit.js';
import { ConflictError, NotFoundError } from '../../../shared/errors.js';
import type { UnitOfWorkPort } from '../../../shared/unit-of-work.js';
import type {
  AuthorizationDecision,
  AuthzRepositoryPort,
  PlatformAssignmentRecord,
} from '../../authz/index.js';

export class UpdatePlatformAdminStatusUseCase {
  constructor(
    private readonly authzRepo: AuthzRepositoryPort,
    private readonly unitOfWork: UnitOfWorkPort,
    private readonly auditLog: AuditLogPort,
  ) {}

  async execute(input: {
    readonly decision: AuthorizationDecision<{ readonly kind: 'platform' }>;
    readonly assignmentId: string;
    readonly status: 'active' | 'revoked';
  }): Promise<PlatformAssignmentRecord> {
    return this.unitOfWork.execute(async (tx) => {
      const existing = await this.authzRepo.findPlatformAssignmentById(input.assignmentId, tx);
      if (!existing) {
        throw new NotFoundError('PLATFORM_ADMIN_NOT_FOUND', 'Platform administrator not found');
      }

      if (existing.roleKey === 'super_admin') {
        throw new ConflictError(
          'CANNOT_REVOKE_SUPER_ADMIN',
          'Root Super Admin assignment cannot be revoked',
        );
      }

      const updated = await this.authzRepo.updatePlatformAssignmentStatus(
        { assignmentId: existing.id, status: input.status },
        tx,
      );

      await this.auditLog.record(
        {
          actorUserId: input.decision.actorUserId,
          scopeType: 'platform',
          action: 'platform.admin_status_updated',
          targetType: 'platform_role_assignment',
          targetId: existing.id,
          metadata: {
            targetUserId: existing.userId,
            previousStatus: existing.status,
            newStatus: updated.status,
          },
        },
        tx,
      );

      return updated;
    });
  }
}
