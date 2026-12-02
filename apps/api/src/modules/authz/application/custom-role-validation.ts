import { ForbiddenError, ValidationError } from '../../../shared/errors.js';
import type { UserId } from '../../authn/index.js';
import {
  isPermissionEligibleForCustomRole,
  PERMISSION_CATALOG_BY_KEY,
} from '../domain/permission-catalog.js';
import type {
  AuthzRepositoryPort,
  OfficeId,
  TenantId,
  TenantScopeMembershipLookupPort,
} from '../domain/policy.js';

export async function validateAndResolveCustomRolePermissions(input: {
  readonly requestedPermissions: readonly string[];
  readonly roleScopeType: 'tenant' | 'office';
  readonly actorUserId: UserId | null;
  readonly actorMembershipId?: string | null;
  readonly actorRoleKey: string;
  readonly tenantId: TenantId;
  readonly officeId?: OfficeId;
  readonly authzRepo: AuthzRepositoryPort;
  readonly membershipLookup: TenantScopeMembershipLookupPort;
}): Promise<readonly string[]> {
  const uniquePermissions = [...new Set(input.requestedPermissions)].sort();

  for (const permission of uniquePermissions) {
    const entry = PERMISSION_CATALOG_BY_KEY.get(permission);
    if (!entry) {
      throw new ValidationError(`Unknown permission key: ${permission}`);
    }
    if (!entry.isActive) {
      throw new ForbiddenError(
        'PERMISSION_INACTIVE',
        `Permission '${permission}' is currently disabled and cannot be granted`,
      );
    }
    if (!isPermissionEligibleForCustomRole(permission, input.roleScopeType)) {
      throw new ForbiddenError(
        'PERMISSION_SCOPE_INELIGIBLE',
        `Permission '${permission}' is not eligible for ${input.roleScopeType}-scoped custom roles`,
      );
    }
  }

  // Tenant Owner holds root authority within their tenant across all eligible catalog permissions.
  // Other roles are bounded by their own active permissions (including active office role when scoped to an office)
  // to prevent privilege escalation.
  if (input.actorRoleKey !== 'tenant_owner') {
    const membership = input.actorMembershipId
      ? await input.membershipLookup.findActiveTenantMembershipById(
          input.actorMembershipId,
          input.tenantId,
        )
      : input.actorUserId
        ? await input.membershipLookup.findActiveTenantMembership(input.actorUserId, input.tenantId)
        : null;

    const officeAccess = input.officeId
      ? input.actorMembershipId
        ? await input.membershipLookup.findActiveOfficeAccessByMembership(
            input.actorMembershipId,
            input.tenantId,
            input.officeId,
          )
        : input.actorUserId
          ? await input.membershipLookup.findActiveOfficeAccess(
              input.actorUserId,
              input.tenantId,
              input.officeId,
            )
          : null
      : null;

    const actorRoleIds = [
      ...(membership ? [membership.roleId, ...(membership.additionalRoleIds ?? [])] : []),
      ...(officeAccess
        ? [
            ...(officeAccess.officeRoleId ? [officeAccess.officeRoleId] : []),
            ...(officeAccess.officeAdditionalRoleIds ?? []),
          ]
        : []),
    ];
    const rolesById = await input.authzRepo.findRolesWithPermissionsByIds(actorRoleIds);
    const isTenantOwnerByRole = actorRoleIds.some(
      (id) => rolesById.get(id)?.key === 'tenant_owner',
    );
    if (isTenantOwnerByRole) {
      return uniquePermissions;
    }

    const actorPermissions = new Set<string>();
    for (const id of actorRoleIds) {
      for (const perm of rolesById.get(id)?.permissions ?? []) {
        actorPermissions.add(perm);
      }
    }

    for (const permission of uniquePermissions) {
      if (!actorPermissions.has(permission)) {
        throw new ForbiddenError(
          'DELEGATION_LIMIT_EXCEEDED',
          `Cannot grant permission '${permission}' because your role does not hold it`,
        );
      }
    }
  }

  return uniquePermissions;
}
