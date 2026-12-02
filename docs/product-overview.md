# Qrew — Product & System Overview

## 1. What Qrew Is
Qrew is a customizable, multi-tenant B2B office and business-management SaaS platform. Qrew delivers isolated, tailored web workspaces to subscribing organizations, structured around a strict multi-tenant hierarchy (`Platform -> Tenant -> Office`, expanding to `Department` and domain modules).

## 2. Workspaces & User Tiers
- **Platform Admin (`/admin`):** Internal Qrew operator console for managing customer tenants, platform administrators, global 2FA/security policies, and platform audit logs. Strictly partitioned from customer accounts.
- **Universal Account Hub (`/dashboard`):** Main Qrew portal where universal customer accounts (`user`) create, own, and switch between one or more independent Tenants.
- **Tenant Sub-Platform (`/t/[tenantSlug]/*` or `[tenantSlug].<rootDomain>`):** Isolated customer environment with tenant-scoped member login, email invitations, member/role management, and tenant audit monitoring (ADR-0007).
- **Office Workspace (`/t/[tenantSlug]/offices/[officeId]`):** Operational branch or location workspace scoped strictly inside its parent Tenant.

## 3. Repository Parts
- **`apps/web`:** Next.js 16 frontend, subdomain-to-portal rewriter (`src/proxy.ts`), and same-origin `/api/[...path]` proxy.
- **`apps/api`:** Hono + Node.js modular monolith on PostgreSQL 18 + Drizzle ORM:
  - `modules/authn` — Better Auth identity, credentials, OAuth, sessions, email verification, password reset, TOTP MFA, rate limiting.
  - `modules/authz` — Server-side permission catalog, custom roles, live `AuthorizationEngine`, and transactional `audit_logs`.
  - `modules/tenancy` — Tenants, offices, memberships, tenant-local member sessions/auth, office assignments, and invitations.
  - `modules/platform-admin` — Super Admin bootstrap, platform admin provisioning, tenant oversight, and platform security settings.
- **`packages/contracts`:** Pure Zod v4 DTOs shared between frontend and API.
- **`packages/config`:** Shared TypeScript presets and ESLint architectural boundary rules (`pnpm lint:arch`).

## 4. Implemented Today vs. Future Product Scope
- **Implemented Foundation:** Multi-tenant & multi-office isolation, universal vs. tenant-scoped identities, granular scoped RBAC & custom roles, email invitations, MFA, and transactional audit trails.
- **Planned / Future Capabilities** *(not yet built—do not invent schemas or workflows ahead of approved milestones)*:
  - `Department` structure and finer organizational units.
  - `Subscription` plans, `Entitlements`, and usage limits (kept separate from `Authorization`).
  - Configurable business entities, fields, and workflows.
  - Operational records (clients, files, employees), finance (expenses, advances, invoicing), and reporting.
  - Unified OKLCH theme engine and per-tenant Theme Package deliverables.

See [Domain Glossary](domain-glossary.md) for canonical terms and [ADRs](adr/README.md) for architectural decisions.
