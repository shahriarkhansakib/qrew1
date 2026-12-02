import { eq, inArray } from 'drizzle-orm';
import { type AppDatabase, resolveDbExecutor } from '../../../db/client.js';
import { generateId } from '../../../shared/id.js';
import type { TransactionContext } from '../../../shared/unit-of-work.js';
import {
  type AuthUserLookupPort,
  type AuthUserSummary,
  asUserId,
  type UserId,
} from '../domain/identity.js';
import { authAccounts, authSessions, authUsers } from './schema.js';

export class DrizzleAuthUserDirectory implements AuthUserLookupPort {
  constructor(private readonly db: AppDatabase) {}

  async findByEmail(email: string, tx?: TransactionContext): Promise<AuthUserSummary | null> {
    const executor = resolveDbExecutor(this.db, tx);
    const normalized = email.trim().toLowerCase();
    const rows = await executor
      .select({
        id: authUsers.id,
        email: authUsers.email,
        name: authUsers.name,
        emailVerified: authUsers.emailVerified,
        twoFactorEnabled: authUsers.twoFactorEnabled,
      })
      .from(authUsers)
      .where(eq(authUsers.email, normalized))
      .limit(1);

    const row = rows[0];
    if (!row) return null;

    return {
      id: asUserId(row.id),
      email: row.email,
      name: row.name,
      emailVerified: row.emailVerified,
      mfaEnabled: row.twoFactorEnabled,
    };
  }

  async findById(userId: UserId): Promise<AuthUserSummary | null> {
    const rows = await this.db
      .select({
        id: authUsers.id,
        email: authUsers.email,
        name: authUsers.name,
        emailVerified: authUsers.emailVerified,
        twoFactorEnabled: authUsers.twoFactorEnabled,
      })
      .from(authUsers)
      .where(eq(authUsers.id, userId))
      .limit(1);

    const row = rows[0];
    if (!row) return null;

    return {
      id: asUserId(row.id),
      email: row.email,
      name: row.name,
      emailVerified: row.emailVerified,
      mfaEnabled: row.twoFactorEnabled,
    };
  }

  async findByIds(userIds: readonly UserId[]): Promise<ReadonlyMap<UserId, AuthUserSummary>> {
    if (userIds.length === 0) {
      return new Map();
    }

    const rows = await this.db
      .select({
        id: authUsers.id,
        email: authUsers.email,
        name: authUsers.name,
        emailVerified: authUsers.emailVerified,
        twoFactorEnabled: authUsers.twoFactorEnabled,
      })
      .from(authUsers)
      .where(inArray(authUsers.id, [...userIds]));

    const map = new Map<UserId, AuthUserSummary>();
    for (const row of rows) {
      const id = asUserId(row.id);
      map.set(id, {
        id,
        email: row.email,
        name: row.name,
        emailVerified: row.emailVerified,
        mfaEnabled: row.twoFactorEnabled,
      });
    }
    return map;
  }

  async provisionVerifiedCredentialUser(
    input: {
      readonly email: string;
      readonly name: string;
      readonly passwordHash: string;
    },
    tx?: TransactionContext,
  ): Promise<AuthUserSummary> {
    const executor = resolveDbExecutor(this.db, tx);
    const normalizedEmail = input.email.trim().toLowerCase();
    const userId = generateId();
    const now = new Date();

    const insertedUsers = await executor
      .insert(authUsers)
      .values({
        id: userId,
        name: input.name.trim(),
        email: normalizedEmail,
        emailVerified: true,
        twoFactorEnabled: false,
        createdAt: now,
        updatedAt: now,
      })
      .returning({
        id: authUsers.id,
        email: authUsers.email,
        name: authUsers.name,
        emailVerified: authUsers.emailVerified,
        twoFactorEnabled: authUsers.twoFactorEnabled,
      });

    const userRow = insertedUsers[0];
    if (!userRow) {
      throw new Error('Failed to provision universal user');
    }

    await executor.insert(authAccounts).values({
      id: generateId(),
      accountId: userRow.id,
      providerId: 'credential',
      userId: userRow.id,
      password: input.passwordHash,
      createdAt: now,
      updatedAt: now,
    });

    return {
      id: asUserId(userRow.id),
      email: userRow.email,
      name: userRow.name,
      emailVerified: userRow.emailVerified,
      mfaEnabled: userRow.twoFactorEnabled,
    };
  }

  async revokeAllSessionsForUser(userId: UserId): Promise<void> {
    await this.db.delete(authSessions).where(eq(authSessions.userId, userId));
  }
}
