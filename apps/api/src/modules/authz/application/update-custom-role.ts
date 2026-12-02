import type { AuditLogPort } from '../../../shared/audit.js';
import { ForbiddenError, NotFoundError } from '../../../shared/errors.js';
import type { UnitOfWorkPort } from '../../../shared/unit-of-work.js';
import type {
  AuthorizationDecision,
  AuthzRepositoryPort,
  OfficeId,
  RoleWithPermissionsRecord,
  TenantId,
  TenantScopeMembershipLookupPort,
} from '../domain/policy.js';
import { validateAndResolveCustomRolePermissions } from './custom-role-validation.js';

export class UpdateCustomRoleUseCase {
  constructor(
    private readonly authzRepo: AuthzRepositoryPort,
    private readonly membershipLookup: TenantScopeMembershipLookupPort,
    private readonly unitOfWork: UnitOfWorkPort,
    private readonly auditLog: AuditLogPort,
  ) {}

  async execute(input: {
    readonly decision: AuthorizationDecision<
      | { readonly kind: 'tenant'; readonly tenantId: TenantId }
      | { readonly kind: 'office'; readonly tenantId: TenantId; readonly officeId: OfficeId }
    >;
    readonly roleId: string;
    readonly name?: string;
    readonly permissions?: readonly string[];
  }): Promise<RoleWithPermissionsRecord> {
    const tenantId = input.decision.scope.tenantId;
    const existing = await this.authzRepo.findRoleById(input.roleId);

    if (!existing || (existing.tenantId !== null && existing.tenantId !== tenantId)) {
      throw new NotFoundError('ROLE_NOT_FOUND', 'Role not found in this tenant');
    }

    if (input.decision.scope.kind === 'office') {
      if (existing.isSystem) {
        if (existing.scopeType !== 'office') {
          throw new NotFoundError('ROLE_NOT_FOUND', 'Role not found in this office');
        }
        throw new ForbiddenError('SYSTEM_ROLE_IMMUTABLE', 'System roles cannot be modified');
      }
      if (existing.scopeType !== 'office' || existing.officeId !== input.decision.scope.officeId) {
        throw new NotFoundError('ROLE_NOT_FOUND', 'Role not found in this office');
      }
    } else if (existing.isSystem || existing.tenantId === null) {
      throw new ForbiddenError('SYSTEM_ROLE_IMMUTABLE', 'System roles cannot be modified');
    }

    const validatedPermissions =
      input.permissions !== undefined
        ? await validateAndResolveCustomRolePermissions({
            requestedPermissions: input.permissions,
            roleScopeType: existing.scopeType as 'tenant' | 'office',
            actorUserId: input.decision.actorUserId,
            actorMembershipId: input.decision.actorMembershipId,
            actorRoleKey: input.decision.roleKey,
            tenantId,
            officeId:
              input.decision.scope.kind === 'office'
                ? input.decision.scope.officeId
                : (existing.officeId ?? undefined),
            authzRepo: this.authzRepo,
            membershipLookup: this.membershipLookup,
          })
        : undefined;

    return this.unitOfWork.execute(async (tx) => {
      const updated = await this.authzRepo.updateCustomRole(
        {
          roleId: existing.id,
          name: input.name?.trim(),
          permissions: validatedPermissions,
        },
        tx,
      );

      await this.auditLog.record(
        {
          actorUserId: input.decision.actorUserId,
          tenantId,
          officeId: existing.officeId,
          scopeType: existing.officeId ? 'office' : 'tenant',
          action: 'role.updated',
          targetType: 'role',
          targetId: updated.id,
          metadata: {
            actorKind: input.decision.actorKind,
            actorMembershipId: input.decision.actorMembershipId,
            actorEmail: input.decision.actorEmail,
            actorName: input.decision.actorName,
            previousName: existing.name,
            newName: updated.name,
            previousPermissions: existing.permissions,
            newPermissions: updated.permissions,
          },
        },
        tx,
      );

      return updated;
    });
  }
}
