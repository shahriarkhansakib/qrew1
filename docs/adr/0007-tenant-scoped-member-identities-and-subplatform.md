# ADR-0007: Universal Account Hub, Tenant Sub-Platforms (`/t/[slug]`), and Tenant-Scoped Member Identities

- **Date:** 2026-11-30
- **Status:** accepted
- **Deciders:** Project Owner

## Context

Qrew separates platform-level tenant creators/owners from invited organization members:

1. A customer who signs up on the main Qrew platform (`qrew.org`) receives a universal `user` identity (`modules/authn` / Better Auth) and can create and manage multiple independent Tenants (e.g., `Tenant A`, `Tenant B`) from a Universal Account Hub, switching into any owned Tenant workspace and returning to the hub.
2. When a Tenant invites a member to a Tenant or Office, that invitee must **not** receive a universal platform `user` account. Instead, clicking the invitation link opens that Tenant's sub-platform (`/t/[tenantSlug]/invitations/accept?token=...`), creates a tenant-scoped member account stored inside that Tenant's membership records, and authenticates on that Tenant's sub-platform (`/t/[tenantSlug]/login`, with tenant-scoped `/forgot-password` and `/reset-password`).
3. Re-inviting an email that already belongs to a Tenant is forbidden unless that member has been permanently deleted from the Tenant.
4. Promoting a tenant-local member to `tenant_owner` (via ownership transfer or owner role promotion) promotes that member to a universal `user` account on the main platform inside the same atomic transaction.

## Decision

1. **Main Platform vs. Tenant Sub-Platform Routing:**
   - Main platform routes (`/login`, `/register`, `/dashboard`, `/admin`) serve Platform Admins (`modules/platform-admin`) and Universal Customer Accounts (`authUsers`). `/dashboard` acts as the Universal Account Hub where universal users create and launch into Tenants.
   - Tenant sub-platform routes (`/t/[tenantSlug]/login`, `/t/[tenantSlug]/invitations/accept`, `/t/[tenantSlug]/forgot-password`, `/t/[tenantSlug]/reset-password`, `/t/[tenantSlug]/dashboard`, `/t/[tenantSlug]/offices/[officeId]`, `/t/[tenantSlug]/monitoring`) serve tenant-scoped workflows, with optional host-header subdomain rewriting (`[tenantSlug].<rootDomain>` -> `/t/[tenantSlug]/...`) in `apps/web/src/proxy.ts`.
2. **Tenant-Scoped Member Storage (`tenant_memberships`):**
   - `tenant_memberships.user_id` is nullable (`NULL` for tenant-local members; references `user.id` for universal users/owners).
   - `tenant_memberships` stores `email` (normalized lowercase), `name`, `password_hash` (`scrypt` compatible with Better Auth), and `email_verified_at`, with `UNIQUE (tenant_id, email)` and partial `UNIQUE (tenant_id, user_id) WHERE user_id IS NOT NULL`.
   - `tenant_member_sessions` and `tenant_member_password_resets` bind to `(tenant_id, membership_id)` via composite foreign keys (`ON DELETE CASCADE`) per ADR-0003.
3. **Strict Session & Scope Isolation:**
   - Better Auth (`modules/authn`) continues to own ONLY universal `user` authentication (`qrew.session_token`).
   - Tenant-local member authentication issues a separate `HttpOnly`, `SameSite=Lax` cookie (`qrew_member_session`) pinned server-side to one `(tenantId, membershipId)`.
   - Universal endpoints (`/api/v1/me`, `/api/v1/tenants` GET/POST, `/api/v1/platform/*`) ignore `qrew_member_session` and require a Better Auth universal session.
   - `AuthorizationEngine` evaluates both `universal_user` and `tenant_member` principals against live PostgreSQL state and rejects any `tenant_member` request targeting `platform` scope or a different `tenantId` (`403`).
4. **Duplicate Email Guard & Permanent Deletion:**
   - Because `tenant_memberships` enforces `UNIQUE (tenant_id, email)` across `active`, `suspended`, and `revoked` statuses, `CreateInvitationUseCase` blocks duplicate invitations for any existing email in the tenant until an authorized administrator permanently deletes that member (`DELETE /api/v1/tenants/:tenantId/members/:membershipId`, disallowed for `tenant_owner` and self).
5. **Ownership Promotion to Universal User:**
   - Making a tenant-local member `tenant_owner` (`TransferTenantOwnershipUseCase` or `UpdateMemberRoleUseCase`) atomically provisions a verified Better Auth `user` + `account` (`providerId = 'credential'`) reusing the member's `scrypt` password hash (or links an existing verified non-admin universal `user` without overwriting its password), clears `password_hash`, revokes tenant-local sessions, and notifies the new owner by email.

## Alternatives Considered

### Dynamic Per-Tenant PostgreSQL Schemas / Tables
- **Pros:** Physical table separation per Tenant.
- **Cons:** Breaks static Drizzle ORM schemas, reviewed forward-only SQL migrations (ADR-0003), and cross-domain transactional safety.
- **Why rejected:** Shared tenant-scoped tables with `UNIQUE (tenant_id, email)` and composite `(tenant_id, id)` foreign keys provide strong database-enforced isolation while preserving Drizzle migration integrity.

### Storing All Invited Members in Global `user` Table with Capability Flags
- **Pros:** Reuses Better Auth login tables directly.
- **Cons:** Creates universal platform user records for tenant-only members and enforces global email uniqueness across unrelated Tenants.
- **Why rejected:** Explicitly violates the requirement that invited members exist only inside their assigned Tenant with no universal account until promoted to `tenant_owner`.

## Consequences

- **Positive:** Clean two-tier SaaS architecture (`qrew.org` owners vs `/t/[slug]` tenant-local members), zero universal `user` records for invited members, full multi-tenant email independence, and seamless promotion on ownership transfer.
- **Negative / Trade-offs:** Maintains two isolated session mechanisms (`qrew.session_token` for Better Auth universal users and `qrew_member_session` for tenant-local members) with unified authorization enforcement in `modules/authz`.
- **Verification:** Verified via `AuthorizationEngine` unit tests, real-PostgreSQL integration tests (`authz-tenancy-workflows.integration.test.ts`, `office-scope.integration.test.ts`), and Playwright E2E tests against Mailpit.
