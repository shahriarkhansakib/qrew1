import type { AuthzRepositoryPort, PermissionCatalogRecord } from '../domain/policy.js';

export class ListPermissionsUseCase {
  constructor(private readonly authzRepo: AuthzRepositoryPort) {}

  async execute(input?: {
    readonly includeInactive?: boolean;
  }): Promise<readonly PermissionCatalogRecord[]> {
    const items = await this.authzRepo.listPermissionCatalog();
    if (input?.includeInactive) {
      return items;
    }
    return items.filter((item) => item.isActive);
  }
}
