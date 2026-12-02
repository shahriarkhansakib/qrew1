import type {
  PlatformTenantOversightPort,
  PlatformTenantSummaryRecord,
} from '../domain/oversight.js';

export class ListPlatformTenantsUseCase {
  constructor(private readonly tenantOversight: PlatformTenantOversightPort) {}

  async execute(): Promise<readonly PlatformTenantSummaryRecord[]> {
    return this.tenantOversight.listAllTenantsWithStats();
  }
}
