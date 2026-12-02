---
trigger: model_decision
description: "Use when building or updating UI components, layouts, forms, tables, or animations/transitions in apps/web"
---

# UI, Layout & Motion Standards

1. **Clarity & Anti-Bloat:** Crisp enterprise B2B SaaS hierarchy; prefer structured tables/lists over redundant card clutter. Every border, badge, and surface tint must have a functional purpose.
2. **Responsive Range (`360px` to `>= 1440px`):**
   - Never lock containers to overflowing pixel widths; use `width: 100%`, `max-width`, and `flex-wrap`.
   - Always set `min-width: 0` on flex/grid parents/children containing truncating text.
   - Wrap wide tables in `overflow-x: auto`; bound modals to `90vw` / `90vh` with `overflow-y: auto`.
3. **Accessibility & Interaction States:**
   - Use semantic `<button>` / `<Link>` controls; give icon-only buttons `aria-label` + centered flex SVG alignment.
   - Cover rest, hover, active, `:focus-visible` (`--focus-ring`), disabled, loading, empty, and error states.
   - Support keyboard navigation (`Tab`, `Enter`/`Space`, `Escape` dismissal) and `>= 4.5:1` text contrast.
4. **Motion Discipline:**
   - Animate GPU-composited properties (`transform`, `opacity`) sparingly; never add global `* { transition: ... }`.
   - Respect `@media (prefers-reduced-motion: reduce)`.
