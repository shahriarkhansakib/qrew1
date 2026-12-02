import { ConflictError } from '../../../shared/errors.js';
import type { TransactionContext } from '../../../shared/unit-of-work.js';
import type { AuthUserLookupPort, UserId } from '../../authn/index.js';
import type { AuthzRepositoryPort } from '../../authz/index.js';
import type {
  TenancyRepositoryPort,
  TenantEntity,
  TenantMembershipRecord,
} from '../domain/tenancy.js';

export async function ensureUniversalUserForOwnerPromotion(input: {
  readonly tenant: TenantEntity;
  readonly targetMembership: TenantMembershipRecord;
  readonly tenancyRepo: TenancyRepositoryPort;
  readonly authzRepo: AuthzRepositoryPort;
  readonly userDirectory: AuthUserLookupPort;
  readonly tx: TransactionContext;
}): Promise<{
  readonly userId: UserId;
  readonly promotedToUniversalUser: boolean;
}> {
  const { tenant, targetMembership, tenancyRepo, authzRepo, userDirectory, tx } = input;

  if (targetMembership.userId) {
    const platformAssignment = await authzRepo.findActivePlatformAssignment(
      targetMembership.userId,
      tx,
    );
    if (platformAssignment) {
      throw new ConflictError(
        'PLATFORM_ADMIN_CUSTOMER_ACCESS_DENIED',
        'Platform administrators cannot become Tenant Owners',
      );
    }
    return {
      userId: targetMembership.userId,
      promotedToUniversalUser: false,
    };
  }

  const existingUser = await userDirectory.findByEmail(targetMembership.email, tx);
  let targetUserId: UserId;

  if (existingUser) {
    const platformAssignment = await authzRepo.findActivePlatformAssignment(existingUser.id, tx);
    if (platformAssignment) {
      throw new ConflictError(
        'PLATFORM_ADMIN_CUSTOMER_ACCESS_DENIED',
        'Platform administrators cannot become Tenant Owners',
      );
    }
    if (!existingUser.emailVerified) {
      throw new ConflictError(
        'TARGET_EMAIL_UNVERIFIED',
        'Existing universal account must verify its email before assuming tenant ownership',
      );
    }
    targetUserId = existingUser.id;
  } else {
    if (!targetMembership.passwordHash) {
      throw new ConflictError(
        'MISSING_MEMBER_CREDENTIALS',
        'Target member does not have credentials to provision a universal owner account',
      );
    }
    const createdUser = await userDirectory.provisionVerifiedCredentialUser(
      {
        email: targetMembership.email,
        name: targetMembership.name,
        passwordHash: targetMembership.passwordHash,
      },
      tx,
    );
    targetUserId = createdUser.id;
  }

  await tenancyRepo.promoteMembershipToUniversalUser(
    {
      tenantId: tenant.id,
      membershipId: targetMembership.id,
      userId: targetUserId,
    },
    tx,
  );
  await tenancyRepo.deleteMemberSessionsForMembership(
    {
      tenantId: tenant.id,
      membershipId: targetMembership.id,
    },
    tx,
  );

  return {
    userId: targetUserId,
    promotedToUniversalUser: true,
  };
}
