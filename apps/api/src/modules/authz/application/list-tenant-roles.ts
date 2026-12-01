import type {
  AuthorizationDecision,
  AuthzRepositoryPort,
  OfficeId,
  RoleWithPermissionsRecord,
  TenantId,
} from '../domain/policy.js';

export class ListTenantRolesUseCase {
  constructor(private readonly authzRepo: AuthzRepositoryPort) {}

  async execute(input: {
    readonly decision: AuthorizationDecision<{
      readonly kind: 'tenant';
      readonly tenantId: TenantId;
    }>;
    readonly officeId?: OfficeId;
  }): Promise<readonly RoleWithPermissionsRecord[]> {
    await this.authzRepo.ensureSystemRolesSeeded();
    return this.authzRepo.listRolesForTenant(input.decision.scope.tenantId, input.officeId);
  }
}
