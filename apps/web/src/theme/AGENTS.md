# Theme Module Guidelines (`src/theme` / `@earatul/theme`)

> Portable instructions for AI coding agents. These rules apply whether this directory is edited inside the **ThemeMachine** monorepo (`packages/theme/src`) or copied directly into a host application (`src/theme`). Keep all relative references modular so changes can sync cleanly back upstream.

---

## 1. Strict Boundaries & Imports

1. **Zero UI or App Coupling**:
   - **NEVER** import UI component libraries (`@earatul/ui`, `@/ui`, `@/components/ui`) or application routes/components from files inside this directory.
   - Communicate exclusively through generated Tier 2 semantic CSS custom properties (`var(--...)`) on `document.documentElement` (`<html>`) and React context (`useTheme()`).
2. **Isolate Framework Adapters**:
   - Keep `next/navigation` (`usePathname()`) strictly isolated to `./next.tsx` (`NextThemeProvider`).
   - All core logic (`./ThemeProvider.tsx`, `./head-script.ts`, `./generator.ts`, `./resolver.ts`, `./storage.ts`, `./color.ts`, `./presets.ts`) must remain framework-agnostic React + DOM/TypeScript so Vite/SPA projects can omit `./next.tsx` cleanly.
3. **Use Extensionless Relative Imports in Next.js App Hosts**:
   - Omit `.js` extensions on relative TypeScript imports (e.g. `import { resolveThemeConfig } from './config';`).
   - This satisfies `"moduleResolution": "bundler"` in `tsconfig.json`, Vitest, Webpack, and Next.js 16 Turbopack (which does not map `.js` relative specifiers to `.ts`/`.tsx` source files). If syncing back to a `NodeNext` `tsc`-compiled `@earatul/theme` package, restore `.js` extensions at publish/sync time or build with `tsup`/`bundler`.

---

## Host Repo `tsconfig.json` Check (When Copying as `src/theme`)

Put these settings in the **host/target project's root `tsconfig.json`** (not inside `src/theme` itself; Next.js 16 sets `"moduleResolution": "bundler"` and `"@/*": ["./src/*"]` by default):

```json
{
  "compilerOptions": {
    "moduleResolution": "bundler",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "exclude": ["node_modules", "**/__tests__/**"]
}
```

- Remove `"**/__tests__/**"` from `exclude` if the host repo has `vitest`, `@testing-library/react`, and `jsdom` installed and runs tests under `src/theme/__tests__/`.

---

## 2. 3-Tier Token Architecture & OKLCH Color Math

1. **Tier 1 → Tier 2 Separation**:
   - **Tier 1 (`ThemePreset` / `ThemeSeeds` in `./types.ts`, `./presets.ts`)**: JSON-serializable seeds (`accent`, `neutral`, optional `status`, `surfaceStyle`). Never read Tier 1 structures from CSS.
   - **Tier 2 (`SemanticTokens` in `./types.ts`, `./generator.ts`, `./styles/tokens.css`)**: `--bg-*`, `--text-*`, `--border-*`, `--accent-*`, `--status-*`, `--scrollbar-*`, `--radius-*`, `--shadow-*`, `--focus-ring`.
   - Always generate deterministic **both** `light` and `dark` tokens from `ThemeSeeds` via `generateModeTokens()` / `generatePresetTokens()`.
2. **WCAG Contrast & Crisp Hairline Borders (`./color.ts`, `./generator.ts`)**:
   - `--text-primary` (against canvas/surface) and `--text-on-accent` (against `--accent-default`) must enforce `>= 4.5:1` WCAG 2.1 contrast in **both** Light and Dark modes.
   - Keep `--border-subtle`, `--border-default`, and `--border-strong` crisp and contrasty (never muddy low-contrast gray) in both modes.
   - Ensure `--accent-default` and `--scrollbar-thumb` vs `--scrollbar-track` maintain accessible contrast (`>= 3:1` for interactive/scrollbar legibility).
3. **Avoid `color-mix(in oklch, ...)` with Neutrals**:
   - In CSS, always prefer `color-mix(in oklab, ...)` over `in oklch` when mixing near-achromatic colors (`chroma < 0.02`), avoiding Chromium powerless-hue (`0deg` magenta-red) glitches.
4. **Keep Tokens, Generator, Styles & Pre-Paint Script in Sync**:
   - Adding or renaming any `SemanticTokenKey` requires updating:
     1. `SemanticTokens` and `SEMANTIC_TOKEN_META` in `./types.ts`
     2. Generation logic in `./generator.ts`
     3. Baseline `:root` / `html[data-mode="dark"]` fallbacks in `./styles/tokens.css`
     4. Optional Tailwind v4 `@theme inline` mappings in `./styles/tailwind.css`
     5. Verification that `./head-script.ts` applies the full generated token map before first paint
     6. Unit tests in `./__tests__/`

---

## 3. Zero-FOUC Pre-Paint, SSR Hydration & Transitions

1. **Blocking `<head>` Initialization (`./head-script.ts`)**:
   - Consumers must emit `getBlockingThemeInitScript(config)` in `<head>` synchronously before body paint, set `suppressHydrationWarning` on `<html>`, and include `<meta name="color-scheme" content="light dark" />` + `<meta name="theme-color" ... />`.
   - Keep rule matching (`./resolver.ts`), OKLCH CSS emission (`./head-script.ts`), and `./ThemeProvider.tsx` behavior deterministic so server HTML -> blocking script -> React mount renders with zero flash.
   - Next.js App Router note (`cacheComponents: true` / static `RootLayout`): never call dynamic request APIs (`cookies()`, `headers()`) in `RootLayout` outside `<Suspense>`.
2. **`color-scheme` & `theme-color` Sync**:
   - Apply `color-scheme: light` / `color-scheme: dark` on `:root` (`html[data-mode="..."]`, not `body`) via `./styles/reset.css` and `document.documentElement.style.colorScheme`.
   - Sync `<meta name="theme-color">` cleanly on mode/preset/route swaps.
3. **Atomic Theme Swaps (No `* { transition }` Lag)**:
   - Never add global `* { transition: color ..., background-color ... }`.
   - `./ThemeProvider.tsx` briefly sets `data-theme-switching="true"` on `<html>` only when resolved tokens actually change, pausing CSS transitions for one animation frame (`./styles/reset.css`).

---

## 4. Storage, Multi-Instance Isolation & Cache Safety

1. **Prefix-Isolated Keys (`./config.ts`, `./storage.ts`)**:
   - Always pass a unique `config.storagePrefix` per host application. All `localStorage` keys (`${prefix}_theme_store_v1`, `${prefix}_tokens_cache_v2`, `${prefix}_active_profile_v1`) and cookie (`${prefix}_state`) derive from it.
   - Never reuse a single module-level cache scalar across multiple `storagePrefix` instances (`profileSnapshotCache` and `storeSnapshotCache` in `./ThemeProvider.tsx` are keyed `Map`s).
2. **Cache Versioning & Cookie Size Guard**:
   - `./ThemeProvider.tsx` reconciles `${prefix}_tokens_cache_v2` against fresh `generateThemeTokens()` output on mount and removes legacy `_tokens_cache_v1` entries in `saveThemeStore()`. If token math changes incompatibly in future versions, bump `_tokens_cache_v2`.
   - Keep `${prefix}_state` cookie payloads bounded (`saveThemeStore()` strips `rules` to `[]` if the encoded cookie string reaches `>= 3600` bytes).
3. **No UI State in Theme Store**:
   - Do not add UI-component state (e.g. sound toggles, icon packs, layout flags) into `ThemeStoreState` (`./types.ts`). Keep that in the UI layer.

---

## 5. CSS Stylesheets (`./styles/`)

- `./styles/styles.css` — Canonical source-copy CSS entrypoint (`@import './tokens.css';` + `@import './reset.css';`). Mirrors `@earatul/theme/styles.css`.
- `./styles/tokens.css` — Light/dark fallback CSS variables + font/motion variables. Keep system fallbacks inside `var(--font-geist-sans, ...)` and `var(--font-geist-mono, ...)` so hosts without Geist fonts still inherit valid system stacks.
- `./styles/reset.css` — Keeps generic element resets wrapped in `@layer base { ... }` so unlayered CSS Modules and Tailwind `@layer utilities` override cleanly; preserves standard `ul`/`ol` list styling.
- `./styles/tailwind.css` — Optional Tailwind CSS v4 bridge defining `@custom-variant dark (&:where([data-mode="dark"], [data-mode="dark"] *));` and `@theme inline` color tokens.

---

## 6. Testing & Verification (`./__tests__/`)

- Any edit to `./color.ts`, `./generator.ts`, `./presets.ts`, `./resolver.ts`, `./storage.ts`, `./head-script.ts`, `./entitlements.ts`, or `./ThemeProvider.tsx` must be covered by Vitest unit tests in `./__tests__/` and pass contrast, FOUC-script, storage/cookie, and multi-prefix isolation assertions.
- Note for copied-source host repos: if `vitest` / `@testing-library/react` / `jsdom` are not installed in the host repo, either install them to keep running `./__tests__/` or exclude `**/__tests__/**` in the host `tsconfig.json`.
- For general HTML/CSS/browser standards (e.g. `color-scheme`, `@layer`, `meta[name="theme-color"]`, `forced-colors`, `prefers-reduced-motion`), consult `modern-web-guidance` if installed in your workspace.
