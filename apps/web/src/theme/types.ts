export type ColorModePreference = 'auto' | 'light' | 'dark';
export type ResolvedMode = 'light' | 'dark';

export type RadiusStyle = 'sharp' | 'rounded' | 'pill';
export type ShadowStyle = 'flat' | 'subtle' | 'elevated';
export type ContrastLevel = 'soft' | 'balanced' | 'crisp';
export type BorderEmphasis = 'subtle' | 'normal' | 'strong';

export interface ThemeSeeds {
  accent: {
    hue: number;
    chroma: number;
  };
  neutral: {
    hue: number;
    chroma: number;
    contrast: ContrastLevel;
  };
  status?: {
    successHue?: number;
    warningHue?: number;
    dangerHue?: number;
    infoHue?: number;
  };
  surfaceStyle: {
    radius: RadiusStyle;
    shadow: ShadowStyle;
    borderEmphasis: BorderEmphasis;
  };
}

export interface SemanticTokens {
  '--bg-canvas': string;
  '--bg-surface': string;
  '--bg-surface-hover': string;
  '--bg-surface-active': string;
  '--bg-elevated': string;
  '--bg-subtle': string;
  '--bg-overlay': string;
  '--text-primary': string;
  '--text-secondary': string;
  '--text-muted': string;
  '--text-on-accent': string;
  '--text-link': string;
  '--border-subtle': string;
  '--border-default': string;
  '--border-strong': string;
  '--focus-ring': string;
  '--accent-default': string;
  '--accent-hover': string;
  '--accent-active': string;
  '--accent-subtle': string;
  '--accent-border': string;
  '--scrollbar-track': string;
  '--scrollbar-thumb': string;
  '--status-success': string;
  '--status-success-bg': string;
  '--status-success-border': string;
  '--status-success-text': string;
  '--status-warning': string;
  '--status-warning-bg': string;
  '--status-warning-border': string;
  '--status-warning-text': string;
  '--status-danger': string;
  '--status-danger-bg': string;
  '--status-danger-border': string;
  '--status-danger-text': string;
  '--status-info': string;
  '--status-info-bg': string;
  '--status-info-border': string;
  '--status-info-text': string;
  '--radius-sm': string;
  '--radius-md': string;
  '--radius-lg': string;
  '--shadow-sm': string;
  '--shadow-md': string;
  '--shadow-lg': string;
}

export type SemanticTokenKey = keyof SemanticTokens;

export interface SemanticTokenMeta {
  key: SemanticTokenKey;
  label: string;
  group: 'Surfaces' | 'Text' | 'Borders & Focus' | 'Accent' | 'Status' | 'Geometry & Elevation';
  kind: 'color' | 'length' | 'shadow';
}

export const SEMANTIC_TOKEN_META: SemanticTokenMeta[] = [
  { key: '--bg-canvas', label: 'Page Canvas', group: 'Surfaces', kind: 'color' },
  { key: '--bg-surface', label: 'Card Surface', group: 'Surfaces', kind: 'color' },
  { key: '--bg-surface-hover', label: 'Surface Hover', group: 'Surfaces', kind: 'color' },
  { key: '--bg-surface-active', label: 'Surface Active', group: 'Surfaces', kind: 'color' },
  { key: '--bg-elevated', label: 'Elevated Surface', group: 'Surfaces', kind: 'color' },
  { key: '--bg-subtle', label: 'Subtle Well', group: 'Surfaces', kind: 'color' },
  { key: '--bg-overlay', label: 'Modal Backdrop', group: 'Surfaces', kind: 'color' },

  { key: '--text-primary', label: 'Primary Text', group: 'Text', kind: 'color' },
  { key: '--text-secondary', label: 'Secondary Text', group: 'Text', kind: 'color' },
  { key: '--text-muted', label: 'Muted Text', group: 'Text', kind: 'color' },
  { key: '--text-on-accent', label: 'Text on Accent', group: 'Text', kind: 'color' },
  { key: '--text-link', label: 'Link Text', group: 'Text', kind: 'color' },

  { key: '--border-subtle', label: 'Subtle Border', group: 'Borders & Focus', kind: 'color' },
  { key: '--border-default', label: 'Default Border', group: 'Borders & Focus', kind: 'color' },
  { key: '--border-strong', label: 'Strong Border', group: 'Borders & Focus', kind: 'color' },
  { key: '--focus-ring', label: 'Focus Ring', group: 'Borders & Focus', kind: 'color' },
  { key: '--scrollbar-track', label: 'Scrollbar Track', group: 'Borders & Focus', kind: 'color' },
  { key: '--scrollbar-thumb', label: 'Scrollbar Thumb', group: 'Borders & Focus', kind: 'color' },

  { key: '--accent-default', label: 'Accent Default', group: 'Accent', kind: 'color' },
  { key: '--accent-hover', label: 'Accent Hover', group: 'Accent', kind: 'color' },
  { key: '--accent-active', label: 'Accent Active', group: 'Accent', kind: 'color' },
  { key: '--accent-subtle', label: 'Accent Subtle Fill', group: 'Accent', kind: 'color' },
  { key: '--accent-border', label: 'Accent Border', group: 'Accent', kind: 'color' },

  { key: '--status-success', label: 'Success Solid', group: 'Status', kind: 'color' },
  { key: '--status-success-bg', label: 'Success Subtle Fill', group: 'Status', kind: 'color' },
  { key: '--status-success-border', label: 'Success Border', group: 'Status', kind: 'color' },
  { key: '--status-success-text', label: 'Success Text', group: 'Status', kind: 'color' },
  { key: '--status-warning', label: 'Warning Solid', group: 'Status', kind: 'color' },
  { key: '--status-warning-bg', label: 'Warning Subtle Fill', group: 'Status', kind: 'color' },
  { key: '--status-warning-border', label: 'Warning Border', group: 'Status', kind: 'color' },
  { key: '--status-warning-text', label: 'Warning Text', group: 'Status', kind: 'color' },
  { key: '--status-danger', label: 'Danger Solid', group: 'Status', kind: 'color' },
  { key: '--status-danger-bg', label: 'Danger Subtle Fill', group: 'Status', kind: 'color' },
  { key: '--status-danger-border', label: 'Danger Border', group: 'Status', kind: 'color' },
  { key: '--status-danger-text', label: 'Danger Text', group: 'Status', kind: 'color' },
  { key: '--status-info', label: 'Info Solid', group: 'Status', kind: 'color' },
  { key: '--status-info-bg', label: 'Info Subtle Fill', group: 'Status', kind: 'color' },
  { key: '--status-info-border', label: 'Info Border', group: 'Status', kind: 'color' },
  { key: '--status-info-text', label: 'Info Text', group: 'Status', kind: 'color' },

  { key: '--radius-sm', label: 'Radius Small', group: 'Geometry & Elevation', kind: 'length' },
  { key: '--radius-md', label: 'Radius Medium', group: 'Geometry & Elevation', kind: 'length' },
  { key: '--radius-lg', label: 'Radius Large', group: 'Geometry & Elevation', kind: 'length' },
  { key: '--shadow-sm', label: 'Shadow Small', group: 'Geometry & Elevation', kind: 'shadow' },
  { key: '--shadow-md', label: 'Shadow Medium', group: 'Geometry & Elevation', kind: 'shadow' },
  { key: '--shadow-lg', label: 'Shadow Large', group: 'Geometry & Elevation', kind: 'shadow' },
];

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  isBuiltIn: boolean;
  basedOnId?: string;
  createdAt: string;
  updatedAt: string;
  seeds: ThemeSeeds;
  overrides?: {
    light?: Partial<SemanticTokens>;
    dark?: Partial<SemanticTokens>;
  };
}

export type RuleMatchType = 'workspace' | 'glob' | 'prefix' | 'exact';

export interface ThemeRule {
  id: string;
  label: string;
  matchType: RuleMatchType;
  pattern: string;
  presetId: string;
  mode: 'inherit' | ColorModePreference;
  enabled: boolean;
}

export type ThemeCustomizationLevel = 'locked' | 'preset-select' | 'seed-builder' | 'full-tokens';

export interface UserThemeEntitlement {
  userId: string;
  displayName: string;
  planLabel: string;
  defaultPresetId: string;
  defaultMode: ColorModePreference;
  provisionedPresets: ThemePreset[];
  customizationLevel: ThemeCustomizationLevel;
  allowModeSwitch: boolean;
  allowRouteRules: boolean;
  maxCustomPresets: number;
}

export interface ThemeCapabilities {
  canSwitchPreset: boolean;
  canSwitchMode: boolean;
  canUseSeedBuilder: boolean;
  canEditRawTokens: boolean;
  canManageRules: boolean;
  maxCustomPresets: number;
}

export interface ThemeStoreState {
  version: 1;
  globalPresetId: string;
  globalMode: ColorModePreference;
  customPresets: ThemePreset[];
  rules: ThemeRule[];
}

export interface StudioPreviewState {
  active: boolean;
  preset: ThemePreset | null;
  modeOverride?: ResolvedMode;
}

export interface ContrastAuditItem {
  id: string;
  label: string;
  foregroundToken: SemanticTokenKey;
  backgroundToken: SemanticTokenKey;
  ratio: number;
  target: number;
  pass: boolean;
  grade: 'AAA' | 'AA' | 'AA Large / UI' | 'Fail';
}

export interface WorkspaceMatchingConfig {
  /**
   * How `matchType: 'workspace'` extracts the active workspace slug from a URL path.
   * - `'nested'` (default): `/workspace/<slug>/...`
   * - `'first-segment'`: `/<slug>/...` (with optional `rootSlug` for `/`)
   */
  mode?: 'nested' | 'first-segment';
  /** Workspace slug returned for `/` when `mode` is `'first-segment'` (e.g. `'landing'`). */
  rootSlug?: string;
  /** Shared routes (e.g. `['/profile']`) that resolve workspace context from query params or sessionStorage. */
  sharedPaths?: string[];
  /** Query parameter names inspected on `sharedPaths` (e.g. `['ws', 'workspace', 'from']`). */
  queryParams?: string[];
  /** Optional `sessionStorage` key inspected on `sharedPaths` when query params are absent. */
  sessionStorageKey?: string;
  /** Optional fallback workspace slug on `sharedPaths` when query params and sessionStorage are empty. */
  sharedFallbackSlug?: string;
  /** Optional lowercase alias map normalizing extracted slugs (e.g. `{ 'tenant-landing': 'tenant' }`). */
  aliases?: Record<string, string>;
}

export interface ThemeSystemConfig {
  presets?: ThemePreset[];
  defaultPresetId?: string;
  defaultMode?: ColorModePreference;
  defaultRules?: ThemeRule[];
  profiles?: UserThemeEntitlement[];
  defaultProfileId?: string;
  /** Key prefix for localStorage and cookie mirrors (default: "tm"). */
  storagePrefix?: string;
  /** Optional workspace slug extraction rules for `matchType: 'workspace'`. */
  workspaceMatching?: WorkspaceMatchingConfig;
}
