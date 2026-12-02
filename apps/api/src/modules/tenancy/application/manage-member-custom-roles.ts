import type { AuditLogPort } from '../../../shared/audit.js';
import { NotFoundError, ValidationError } from '../../../shared/errors.js';
import type { UnitOfWorkPort } from '../../../shared/unit-of-work.js';
import type {
  AuthorizationDecision,
  AuthzRepositoryPort,
  OfficeId,
  TenantId,
  TenantScopeMembershipLookupPort,
} from '../../authz/index.js';
import type { AttachedRoleRecord, TenancyRepositoryPort } from '../domain/tenancy.js';
import { resolveAttachedRoleRecords } from './list-tenant-members.js';
import {
  assertActorCanDelegateOfficeRole,
  assertActorCanDelegateTenantRole,
  resolveEligibleOfficeRole,
  resolveEligibleTenantRole,
} from './role-validation.js';

export class AttachMemberCustomRoleUseCase {
  constructor(
    private readonly tenancyRepo: TenancyRepositoryPort,
    private readonly authzRepo: AuthzRepositoryPort,
    private readonly membershipLookup: TenantScopeMembershipLookupPort,
    private readonly unitOfWork: UnitOfWorkPort,
    private readonly auditLog: AuditLogPort,
  ) {}

  async execute(input: {
    readonly decision: AuthorizationDecision<{
      readonly kind: 'tenant';
      readonly tenantId: TenantId;
    }>;
    readonly membershipId: string;
    readonly roleId: string;
  }): Promise<{
    readonly membershipId: string;
    readonly customRoles: readonly AttachedRoleRecord[];
  }> {
    const tenantId = input.decision.scope.tenantId;
    const role = await resolveEligibleTenantRole({
      authzRepo: this.authzRepo,
      tenantId,
      roleId: input.roleId,
    });

    if (role.isSystem) {
      throw new ValidationError(
        'Only custom tenant roles can be added alongside a member primary role',
      );
    }

    await assertActorCanDelegateTenantRole({
      authzRepo: this.authzRepo,
      membershipLookup: this.membershipLookup,
      actorUserId: input.decision.actorUserId,
      actorMembershipId: input.decision.actorMembershipId,
      actorRoleKey: input.decision.roleKey,
      tenantId,
      targetRole: role,
    });

    const roleIdsAfter = await this.unitOfWork.execute(async (tx) => {
      const membership = await this.tenancyRepo.findMembershipById(
        tenantId,
        input.membershipId,
        tx,
      );
      if (!membership) {
        throw new NotFoundError('MEMBERSHIP_NOT_FOUND', 'Tenant membership not found');
      }

      const newlyAttached = await this.tenancyRepo.attachMemberCustomRole(
        {
          tenantId,
          membershipId: membership.id,
          roleId: role.id,
        },
        tx,
      );

      await this.auditLog.record(
        {
          actorUserId: input.decision.actorUserId,
          tenantId,
          scopeType: 'tenant',
          action: 'membership.custom_role_added',
          targetType: 'tenant_membership',
          targetId: membership.id,
          metadata: {
            actorKind: input.decision.actorKind,
            actorMembershipId: input.decision.actorMembershipId,
            actorEmail: input.decision.actorEmail,
            actorName: input.decision.actorName,
            targetMembershipId: membership.id,
            targetEmail: membership.email,
            roleId: role.id,
            roleKey: role.key,
            roleName: role.name,
            newlyAttached,
          },
        },
        tx,
      );

      const map = await this.tenancyRepo.listAdditionalRolesForMemberships(
        tenantId,
        [membership.id],
        tx,
      );
      return map.get(membership.id) ?? [];
    });

    const tenantRoles = await this.authzRepo.listRolesForTenant(tenantId);
    const rolesById = new Map(tenantRoles.map((r) => [r.id, r]));
    return {
      membershipId: input.membershipId,
      customRoles: resolveAttachedRoleRecords(roleIdsAfter, rolesById),
    };
  }
}

export class DetachMemberCustomRoleUseCase {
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
    readonly roleId: string;
  }): Promise<{
    readonly membershipId: string;
    readonly customRoles: readonly AttachedRoleRecord[];
  }> {
    const tenantId = input.decision.scope.tenantId;

    const roleIdsAfter = await this.unitOfWork.execute(async (tx) => {
      const membership = await this.tenancyRepo.findMembershipById(
        tenantId,
        input.membershipId,
        tx,
      );
      if (!membership) {
        throw new NotFoundError('MEMBERSHIP_NOT_FOUND', 'Tenant membership not found');
      }

      const detached = await this.tenancyRepo.detachMemberCustomRole(
        {
          tenantId,
          membershipId: membership.id,
          roleId: input.roleId,
        },
        tx,
      );
      if (!detached) {
        throw new NotFoundError(
          'MEMBER_CUSTOM_ROLE_NOT_FOUND',
          'Attached custom role not found on this tenant member',
        );
      }

      const role = await this.authzRepo.findRoleById(input.roleId, tx);
      await this.auditLog.record(
        {
          actorUserId: input.decision.actorUserId,
          tenantId,
          scopeType: 'tenant',
          action: 'membership.custom_role_removed',
          targetType: 'tenant_membership',
          targetId: membership.id,
          metadata: {
            actorKind: input.decision.actorKind,
            actorMembershipId: input.decision.actorMembershipId,
            actorEmail: input.decision.actorEmail,
            actorName: input.decision.actorName,
            targetMembershipId: membership.id,
            targetEmail: membership.email,
            roleId: input.roleId,
            roleKey: role?.key ?? null,
            roleName: role?.name ?? null,
          },
        },
        tx,
      );

      const map = await this.tenancyRepo.listAdditionalRolesForMemberships(
        tenantId,
        [membership.id],
        tx,
      );
      return map.get(membership.id) ?? [];
    });

    const tenantRoles = await this.authzRepo.listRolesForTenant(tenantId);
    const rolesById = new Map(tenantRoles.map((r) => [r.id, r]));
    return {
      membershipId: input.membershipId,
      customRoles: resolveAttachedRoleRecords(roleIdsAfter, rolesById),
    };
  }
}

export class AttachOfficeMemberCustomRoleUseCase {
  constructor(
    private readonly tenancyRepo: TenancyRepositoryPort,
    private readonly authzRepo: AuthzRepositoryPort,
    private readonly membershipLookup: TenantScopeMembershipLookupPort,
    private readonly unitOfWork: UnitOfWorkPort,
    private readonly auditLog: AuditLogPort,
  ) {}

  async execute(input: {
    readonly decision: AuthorizationDecision<{
      readonly kind: 'office';
      readonly tenantId: TenantId;
      readonly officeId: OfficeId;
    }>;
    readonly assignmentId: string;
    readonly roleId: string;
  }): Promise<{
    readonly assignmentId: string;
    readonly customRoles: readonly AttachedRoleRecord[];
  }> {
    const { tenantId, officeId } = input.decision.scope;
    const role = await resolveEligibleOfficeRole({
      authzRepo: this.authzRepo,
      tenantId,
      officeId,
      roleId: input.roleId,
    });

    if (role.isSystem) {
      throw new ValidationError(
        'Only custom office roles can be added alongside an office primary role',
      );
    }

    await assertActorCanDelegateOfficeRole({
      authzRepo: this.authzRepo,
      membershipLookup: this.membershipLookup,
      actorUserId: input.decision.actorUserId,
      actorMembershipId: input.decision.actorMembershipId,
      actorRoleKey: input.decision.roleKey,
      tenantId,
      officeId,
      targetRole: role,
    });

    const roleIdsAfter = await this.unitOfWork.execute(async (tx) => {
      const office = await this.tenancyRepo.findOfficeById(tenantId, officeId, tx);
      if (office?.status !== 'active') {
        throw new NotFoundError('OFFICE_NOT_FOUND', 'Active office not found in this tenant');
      }

      const assignment = await this.tenancyRepo.findOfficeAssignmentById(
        tenantId,
        officeId,
        input.assignmentId,
        tx,
      );
      if (!assignment) {
        throw new NotFoundError('OFFICE_ASSIGNMENT_NOT_FOUND', 'Office assignment not found');
      }

      const newlyAttached = await this.tenancyRepo.attachOfficeAssignmentCustomRole(
        {
          tenantId,
          officeId,
          assignmentId: assignment.id,
          roleId: role.id,
        },
        tx,
      );

      await this.auditLog.record(
        {
          actorUserId: input.decision.actorUserId,
          tenantId,
          officeId,
          scopeType: 'office',
          action: 'office_assignment.custom_role_added',
          targetType: 'office_assignment',
          targetId: assignment.id,
          metadata: {
            actorKind: input.decision.actorKind,
            actorMembershipId: input.decision.actorMembershipId,
            actorEmail: input.decision.actorEmail,
            actorName: input.decision.actorName,
            assignmentId: assignment.id,
            membershipId: assignment.membershipId,
            roleId: role.id,
            roleKey: role.key,
            roleName: role.name,
            newlyAttached,
          },
        },
        tx,
      );

      const map = await this.tenancyRepo.listAdditionalRolesForOfficeAssignments(
        tenantId,
        [assignment.id],
        tx,
      );
      return map.get(assignment.id) ?? [];
    });

    const officeRoles = await this.authzRepo.listRolesForOffice(tenantId, officeId);
    const rolesById = new Map(officeRoles.map((r) => [r.id, r]));
    return {
      assignmentId: input.assignmentId,
      customRoles: resolveAttachedRoleRecords(roleIdsAfter, rolesById),
    };
  }
}

export class DetachOfficeMemberCustomRoleUseCase {
  constructor(
    private readonly tenancyRepo: TenancyRepositoryPort,
    private readonly authzRepo: AuthzRepositoryPort,
    private readonly unitOfWork: UnitOfWorkPort,
    private readonly auditLog: AuditLogPort,
  ) {}

  async execute(input: {
    readonly decision: AuthorizationDecision<{
      readonly kind: 'office';
      readonly tenantId: TenantId;
      readonly officeId: OfficeId;
    }>;
    readonly assignmentId: string;
    readonly roleId: string;
  }): Promise<{
    readonly assignmentId: string;
    readonly customRoles: readonly AttachedRoleRecord[];
  }> {
    const { tenantId, officeId } = input.decision.scope;

    const roleIdsAfter = await this.unitOfWork.execute(async (tx) => {
      const assignment = await this.tenancyRepo.findOfficeAssignmentById(
        tenantId,
        officeId,
        input.assignmentId,
        tx,
      );
      if (!assignment) {
        throw new NotFoundError('OFFICE_ASSIGNMENT_NOT_FOUND', 'Office assignment not found');
      }

      const detached = await this.tenancyRepo.detachOfficeAssignmentCustomRole(
        {
          tenantId,
          officeId,
          assignmentId: assignment.id,
          roleId: input.roleId,
        },
        tx,
      );
      if (!detached) {
        throw new NotFoundError(
          'OFFICE_CUSTOM_ROLE_NOT_FOUND',
          'Attached custom role not found on this office assignment',
        );
      }

      const role = await this.authzRepo.findRoleById(input.roleId, tx);
      await this.auditLog.record(
        {
          actorUserId: input.decision.actorUserId,
          tenantId,
          officeId,
          scopeType: 'office',
          action: 'office_assignment.custom_role_removed',
          targetType: 'office_assignment',
          targetId: assignment.id,
          metadata: {
            actorKind: input.decision.actorKind,
            actorMembershipId: input.decision.actorMembershipId,
            actorEmail: input.decision.actorEmail,
            actorName: input.decision.actorName,
            assignmentId: assignment.id,
            membershipId: assignment.membershipId,
            roleId: input.roleId,
            roleKey: role?.key ?? null,
            roleName: role?.name ?? null,
          },
        },
        tx,
      );

      const map = await this.tenancyRepo.listAdditionalRolesForOfficeAssignments(
        tenantId,
        [assignment.id],
        tx,
      );
      return map.get(assignment.id) ?? [];
    });

    const officeRoles = await this.authzRepo.listRolesForOffice(tenantId, officeId);
    const rolesById = new Map(officeRoles.map((r) => [r.id, r]));
    return {
      assignmentId: input.assignmentId,
      customRoles: resolveAttachedRoleRecords(roleIdsAfter, rolesById),
    };
  }
}
