---
trigger: model_decision
description: "Use when styling components, handling light/dark mode, or working on workspace/tenant theming in apps/web"
---

# Theme Tokens & Workspace Isolation

1. **Semantic Tokens Only (Enforced by `test:unit`):**
   - Use Tier 2 semantic CSS variables (`--bg-*`, `--text-*`, `--border-*`, `--accent-*`, `--status-*`, `--radius-*`, `--shadow-*`, `--focus-ring`, `--scrollbar-*`) from `apps/web/src/theme/`.
   - Never introduce hardcoded surface/text hex values or banned legacy variables (`--qrew-*`, `--panel-accent*`, `--panel-btn*`, `--color-success/warning/danger/info*`).
2. **Dark Mode & Zero-FOUC:**
   - Target `html[data-mode="dark"]` (or Tailwind `dark:` variant mapped in `src/theme/styles/tailwind.css`), never `[data-theme="dark"]` or CSS `.dark` selectors.
   - Keep pre-paint `<head>` initialization via `getBlockingThemeInitScript(QREW_THEME_CONFIG)` in `apps/web/src/app/layout.tsx`.
   - Prefer `color-mix(in oklab, ...)` when blending near-neutrals to avoid hue shifts.
3. **Strict Workspace vs. Tenant Deliverable Isolation:**
   - Live Qrew platform, tenant-portal, and office workspaces keep their governed workspace chrome and must never be overwritten by unapplied theme-builder previews or other tenants' theme packages.
4. **Scope Engine Details Locally:** Keep theme-engine internals documented in `apps/web/src/theme/AGENTS.md`, not here.
