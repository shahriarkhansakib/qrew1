---
trigger: model_decision
description: "Use ONLY when creating, updating, or refactoring AGENTS.md, .agents/rules/*.md, or .agents/skills/*/SKILL.md"
---

# Authoring Lean Rules & Skills

1. **Enforce in Code First:** Never write prose for anything `biome`, `eslint`, `tsc`, `drizzle`, or `vitest` can check automatically after edits.
2. **Hard Size Caps:**
   - Root `AGENTS.md` `<= 75` lines (~3 KB).
   - Each `.agents/rules/<prefix>-*.md` `<= 40` lines (~1.5 KB).
   - Each `.agents/skills/<name>/SKILL.md` `<= 60` lines (~2.5 KB); move bulky templates/examples into `references/` or `docs/`.
3. **Naming & Scope Convention (`.agents/rules/`):**
   - Prefix rules by domain: `arch-*` (module/system boundaries), `ui-*` (layout/UX/motion), `theme-*` (tokens/scoping), `agent-*` (agent meta-rules).
   - Default new domain rules to `trigger: model_decision` with a crisp trigger description; reserve `trigger: always_on` strictly for repo-wide safety invariants.
   - Place module-internal rules in folder-scoped `AGENTS.md` (0 baseline tokens outside that directory).
4. **Skill Discipline:** Consolidate related procedures into existing skills before adding a new skill (every skill adds header metadata on every turn). Avoid documenting unbuilt future workflows.
