import { z } from 'zod';
import { UuidV7Schema } from './common.js';

export const RoleKeySchema = z
  .string()
  .trim()
  .min(2)
  .max(63)
  .regex(
    /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/,
    'Role key must contain lowercase letters, numbers, hyphens, or underscores',
  );

export const PermissionScopeTypeSchema = z.enum(['platform', 'tenant', 'office', 'shared']);
export type PermissionScopeType = z.infer<typeof PermissionScopeTypeSchema>;

export const PermissionCatalogItemDtoSchema = z.object({
  id: UuidV7Schema,
  catalogCode: z.string(),
  key: z.string(),
  scopeType: PermissionScopeTypeSchema,
  moduleKey: z.string(),
  description: z.string(),
  isActive: z.boolean(),
});

export type PermissionCatalogItemDto = z.infer<typeof PermissionCatalogItemDtoSchema>;

export const RoleScopeTypeSchema = z.enum(['platform', 'tenant', 'office']);
export type RoleScopeType = z.infer<typeof RoleScopeTypeSchema>;

export const RoleDtoSchema = z.object({
  id: UuidV7Schema,
  tenantId: UuidV7Schema.nullable(),
  officeId: UuidV7Schema.nullable(),
  scopeType: RoleScopeTypeSchema,
  key: z.string(),
  name: z.string(),
  isSystem: z.boolean(),
  permissions: z.array(z.string()),
  createdAt: z.string(),
});

export type RoleDto = z.infer<typeof RoleDtoSchema>;

export const CreateCustomRoleRequestSchema = z.object({
  key: RoleKeySchema,
  name: z.string().trim().min(2).max(100),
  scopeType: z.enum(['tenant', 'office']),
  officeId: UuidV7Schema.optional(),
  permissions: z.array(z.string().trim().min(1)).default([]),
});

export type CreateCustomRoleRequest = z.infer<typeof CreateCustomRoleRequestSchema>;

export const CreateOfficeCustomRoleRequestSchema = z.object({
  key: RoleKeySchema,
  name: z.string().trim().min(2).max(100),
  permissions: z.array(z.string().trim().min(1)).default([]),
});

export type CreateOfficeCustomRoleRequest = z.infer<typeof CreateOfficeCustomRoleRequestSchema>;

export const UpdateCustomRoleRequestSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    permissions: z.array(z.string().trim().min(1)).optional(),
  })
  .refine((data) => data.name !== undefined || data.permissions !== undefined, {
    message: 'At least one of name or permissions must be provided',
  });

export type UpdateCustomRoleRequest = z.infer<typeof UpdateCustomRoleRequestSchema>;

export const AuditScopeTypeSchema = z.enum(['authn', 'platform', 'tenant', 'office']);
export type AuditScopeType = z.infer<typeof AuditScopeTypeSchema>;

export const AuditLogDtoSchema = z.object({
  id: UuidV7Schema,
  actorUserId: UuidV7Schema.nullable(),
  actorEmail: z.string().nullable(),
  actorName: z.string().nullable(),
  tenantId: UuidV7Schema.nullable(),
  officeId: UuidV7Schema.nullable(),
  scopeType: AuditScopeTypeSchema,
  action: z.string(),
  targetType: z.string(),
  targetId: z.string(),
  metadata: z.record(z.string(), z.unknown()),
  createdAt: z.string(),
});

export type AuditLogDto = z.infer<typeof AuditLogDtoSchema>;

export const AuditLogQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  action: z.string().trim().max(120).optional(),
  scopeType: AuditScopeTypeSchema.optional(),
});

export type AuditLogQuery = z.infer<typeof AuditLogQuerySchema>;

export const OfficeAuditLogQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  action: z.string().trim().max(120).optional(),
});

export type OfficeAuditLogQuery = z.infer<typeof OfficeAuditLogQuerySchema>;
