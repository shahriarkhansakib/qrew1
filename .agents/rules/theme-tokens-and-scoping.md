---
trigger: model_decision
description: "Use when styling components, handling light/dark mode, or working on workspace/tenant theming in apps/web"
---

# Theme Tokens & Workspace Isolation

1. **Semantic Tokens Only (Target State):**
   - Use Tier 2 semantic CSS variables (`--bg-*`, `--text-*`, `--border-*`, `--accent-*`, `--status-*`, `--radius-*`, `--shadow-*`, `--focus-ring`, `--scrollbar-*`) once the unified theme engine is ported.
   - Do not introduce new hardcoded surface/text hex values or legacy `--qrew-*` / `--panel-accent*` variables in new code (existing files will be migrated in Phase 2).
2. **Dark Mode & Zero-FOUC:**
   - Target `html[data-mode="dark"]` (for new unified theme styles; never `[data-theme="dark"]`).
   - Prefer `color-mix(in oklab, ...)` when blending near-neutrals to avoid hue shifts.
3. **Strict Workspace vs. Tenant Deliverable Isolation:**
   - Live Qrew platform, tenant-portal, and office workspaces keep their governed workspace chrome and must never be overwritten by unapplied theme-builder previews or other tenants' theme packages.
   - Per-user appearance overrides must remain bounded to the active user/tenant deliverable scope.
4. **Scope Engine Details Locally:** Keep theme-engine internals in `apps/web/src/theme/AGENTS.md` (when ported), not here.
