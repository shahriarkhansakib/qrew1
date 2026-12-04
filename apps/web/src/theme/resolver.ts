import type { ResolvedWorkspaceMatchingConfig } from './config';
import { deriveCapabilities } from './entitlements';
import { generateModeTokens } from './generator';
import { BUILT_IN_PRESETS } from './presets';
import type {
  ColorModePreference,
  ResolvedMode,
  SemanticTokens,
  StudioPreviewState,
  ThemeCapabilities,
  ThemePreset,
  ThemeRule,
  ThemeStoreState,
  UserThemeEntitlement,
  WorkspaceMatchingConfig,
} from './types';

export interface ResolvedThemeResult {
  preset: ThemePreset;
  allPresets: ThemePreset[];
  capabilities: ThemeCapabilities;
  modePreference: ColorModePreference;
  resolvedMode: ResolvedMode;
  tokens: SemanticTokens;
  matchedRule: ThemeRule | null;
  resolvedWorkspace: string | null;
  source: 'studio-preview' | 'rule' | 'global' | 'fallback';
}

const DEFAULT_FULL_CAPABILITIES: ThemeCapabilities = {
  canSwitchPreset: true,
  canSwitchMode: true,
  canUseSeedBuilder: true,
  canEditRawTokens: true,
  canManageRules: true,
  maxCustomPresets: 50,
};

export function normalizePathname(pathname: string): string {
  const clean = (pathname.split('?')[0] ?? '').split('#')[0]?.trim() ?? '';
  if (!clean || clean === '/') return '/';
  const withSlash = clean.startsWith('/') ? clean : `/${clean}`;
  return withSlash.length > 1 && withSlash.endsWith('/') ? withSlash.slice(0, -1) : withSlash;
}

export function extractWorkspaceSlug(
  pathname: string,
  workspaceMatching?: WorkspaceMatchingConfig | ResolvedWorkspaceMatchingConfig | null,
  search?: string | null,
  sessionWorkspace?: string | null,
): string | null {
  const norm = normalizePathname(pathname);
  let slug: string | null = null;

  if (workspaceMatching?.mode === 'first-segment') {
    const sharedPaths = workspaceMatching.sharedPaths ?? [];
    const isShared = sharedPaths.some((p) => normalizePathname(p) === norm);
    if (isShared) {
      if (search && workspaceMatching.queryParams?.length) {
        const sp = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
        for (const param of workspaceMatching.queryParams) {
          const val = sp.get(param)?.trim();
          if (val) {
            slug = val;
            break;
          }
        }
      }
      if (!slug && sessionWorkspace?.trim()) {
        slug = sessionWorkspace.trim();
      }
      if (!slug && workspaceMatching.sharedFallbackSlug?.trim()) {
        slug = workspaceMatching.sharedFallbackSlug.trim();
      }
    }

    if (!slug) {
      if (norm === '/') {
        slug = workspaceMatching.rootSlug?.trim() || null;
      } else {
        const seg = norm.slice(1).split('/')[0] || '';
        slug = seg ? decodeURIComponent(seg) : null;
      }
    }
  } else {
    const match = norm.match(/^\/workspace\/([^/]+)(?:\/|$)/i);
    slug = match?.[1] ? decodeURIComponent(match[1]) : null;
  }

  if (slug && workspaceMatching?.aliases) {
    const alias = workspaceMatching.aliases[slug.toLowerCase()];
    if (alias) slug = alias;
  }

  return slug || null;
}

export function getRuleMatchScore(
  rule: ThemeRule,
  pathname: string,
  workspaceMatching?: WorkspaceMatchingConfig | ResolvedWorkspaceMatchingConfig | null,
  search?: string | null,
  sessionWorkspace?: string | null,
): number {
  if (!rule.enabled) return -1;
  const normPath = normalizePathname(pathname);
  const rawPattern = rule.pattern.trim();
  if (!rawPattern) return -1;

  if (rule.matchType === 'exact') {
    const normPattern = normalizePathname(rawPattern);
    return normPath === normPattern ? 3000 + normPattern.length : -1;
  }

  if (rule.matchType === 'workspace') {
    const activeSlug = extractWorkspaceSlug(normPath, workspaceMatching, search, sessionWorkspace);
    if (!activeSlug) return -1;
    const targetSlug = rawPattern.replace(/^\/?workspace\//i, '').replace(/^\/+|\/+$/g, '');
    if (!targetSlug) return -1;
    return activeSlug.toLowerCase() === targetSlug.toLowerCase() ? 2000 + targetSlug.length : -1;
  }

  if (rule.matchType === 'glob') {
    const escaped = rawPattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    if (new RegExp(`^${escaped}$`, 'i').test(normPath)) {
      return 1500 + rawPattern.replace(/\*/g, '').length;
    }
    return -1;
  }

  if (rule.matchType === 'prefix') {
    const normPrefix = normalizePathname(rawPattern);
    if (normPrefix === '/') {
      return 1001;
    }
    if (normPath === normPrefix || normPath.startsWith(`${normPrefix}/`)) {
      return 1000 + normPrefix.length;
    }
    return -1;
  }

  return -1;
}

export function findMatchingRule(
  rules: ThemeRule[],
  pathname: string,
  workspaceMatching?: WorkspaceMatchingConfig | ResolvedWorkspaceMatchingConfig | null,
  search?: string | null,
  sessionWorkspace?: string | null,
): ThemeRule | null {
  let bestRule: ThemeRule | null = null;
  let bestScore = -1;

  for (const rule of rules) {
    const score = getRuleMatchScore(rule, pathname, workspaceMatching, search, sessionWorkspace);
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }

  return bestRule;
}

export function resolveColorMode(
  preference: ColorModePreference,
  systemPrefersDark: boolean,
): ResolvedMode {
  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  return systemPrefersDark ? 'dark' : 'light';
}

export function resolveThemeForPath(params: {
  pathname: string;
  state: ThemeStoreState;
  systemPrefersDark: boolean;
  studioPreview?: StudioPreviewState | null;
  entitlement?: UserThemeEntitlement | null;
  workspaceMatching?: WorkspaceMatchingConfig | ResolvedWorkspaceMatchingConfig | null;
  search?: string | null;
  sessionWorkspace?: string | null;
  provisionedPresetsOverride?: ThemePreset[];
  defaultPresetIdOverride?: string;
  defaultModeOverride?: ColorModePreference;
  capabilitiesOverride?: Partial<ThemeCapabilities>;
}): ResolvedThemeResult {
  const {
    pathname,
    state,
    systemPrefersDark,
    studioPreview,
    entitlement,
    workspaceMatching,
    search,
    sessionWorkspace,
    provisionedPresetsOverride,
    defaultPresetIdOverride,
    defaultModeOverride,
    capabilitiesOverride,
  } = params;

  const resolvedWorkspace = extractWorkspaceSlug(
    pathname,
    workspaceMatching,
    search,
    sessionWorkspace,
  );

  const baseCapabilities = entitlement
    ? deriveCapabilities(entitlement)
    : DEFAULT_FULL_CAPABILITIES;
  const capabilities: ThemeCapabilities = capabilitiesOverride
    ? { ...baseCapabilities, ...capabilitiesOverride }
    : baseCapabilities;

  const provisioned = provisionedPresetsOverride?.length
    ? provisionedPresetsOverride
    : entitlement
      ? entitlement.provisionedPresets
      : BUILT_IN_PRESETS;

  // Enforce tier-gated custom presets and strip raw token overrides if user lacks full-tokens tier
  const allowedCustomPresets = capabilities.canUseSeedBuilder
    ? state.customPresets
        .slice(0, capabilities.maxCustomPresets)
        .map((p) => (capabilities.canEditRawTokens ? p : { ...p, overrides: undefined }))
    : [];

  const allPresets = [...provisioned, ...allowedCustomPresets];
  const effectiveDefaultPresetId = defaultPresetIdOverride ?? entitlement?.defaultPresetId;
  const fallbackPreset =
    allPresets.find((p) => p.id === effectiveDefaultPresetId) ??
    allPresets[0] ??
    BUILT_IN_PRESETS[0];
  if (!fallbackPreset) {
    throw new Error('No theme presets are configured.');
  }

  const findPreset = (id: string): { preset: ThemePreset; found: boolean } => {
    const found = allPresets.find((p) => p.id === id);
    return found ? { preset: found, found: true } : { preset: fallbackPreset, found: false };
  };

  const effectiveDefaultMode = defaultModeOverride ?? entitlement?.defaultMode ?? state.globalMode;
  const baseModePreference: ColorModePreference = capabilities.canSwitchMode
    ? state.globalMode
    : effectiveDefaultMode;

  if (capabilities.canUseSeedBuilder && studioPreview?.active && studioPreview.preset) {
    const previewPreset = capabilities.canEditRawTokens
      ? studioPreview.preset
      : { ...studioPreview.preset, overrides: undefined };
    const effectiveModePref = capabilities.canSwitchMode
      ? (studioPreview.modeOverride ?? baseModePreference)
      : baseModePreference;
    const resolvedMode = resolveColorMode(effectiveModePref, systemPrefersDark);
    return {
      preset: previewPreset,
      allPresets,
      capabilities,
      modePreference: effectiveModePref,
      resolvedMode,
      tokens: generateModeTokens(previewPreset, resolvedMode),
      matchedRule: null,
      resolvedWorkspace,
      source: 'studio-preview',
    };
  }

  const matchedRule = capabilities.canManageRules
    ? findMatchingRule(state.rules, pathname, workspaceMatching, search, sessionWorkspace)
    : null;

  if (matchedRule) {
    const targetPresetId = capabilities.canSwitchPreset ? matchedRule.presetId : fallbackPreset.id;
    const { preset, found } = findPreset(targetPresetId);
    const modePreference: ColorModePreference =
      capabilities.canSwitchMode && matchedRule.mode !== 'inherit'
        ? matchedRule.mode
        : baseModePreference;
    const resolvedMode = resolveColorMode(modePreference, systemPrefersDark);
    return {
      preset,
      allPresets,
      capabilities,
      modePreference,
      resolvedMode,
      tokens: generateModeTokens(preset, resolvedMode),
      matchedRule,
      resolvedWorkspace,
      source: found ? 'rule' : 'fallback',
    };
  }

  const requestedGlobalPresetId = capabilities.canSwitchPreset
    ? state.globalPresetId
    : fallbackPreset.id;
  const { preset, found } = findPreset(requestedGlobalPresetId);
  const resolvedMode = resolveColorMode(baseModePreference, systemPrefersDark);

  return {
    preset,
    allPresets,
    capabilities,
    modePreference: baseModePreference,
    resolvedMode,
    tokens: generateModeTokens(preset, resolvedMode),
    matchedRule: null,
    resolvedWorkspace,
    source: found ? 'global' : 'fallback',
  };
}
