import { createFullAccessEntitlement, DEFAULT_PROFILE_ID } from './entitlements';
import { BUILT_IN_PRESETS } from './presets';
import type {
  ColorModePreference,
  ThemePreset,
  ThemeRule,
  ThemeSystemConfig,
  UserThemeEntitlement,
  WorkspaceMatchingConfig,
} from './types';

export interface ResolvedWorkspaceMatchingConfig {
  mode: 'nested' | 'first-segment';
  rootSlug: string | null;
  sharedPaths: string[];
  queryParams: string[];
  sessionStorageKey: string | null;
  sharedFallbackSlug: string | null;
  aliases: Record<string, string>;
}

export interface ResolvedThemeSystemConfig {
  presets: ThemePreset[];
  defaultPresetId: string;
  defaultMode: ColorModePreference;
  defaultRules: ThemeRule[];
  profiles: UserThemeEntitlement[];
  defaultProfileId: string;
  storageKeyBase: string;
  tokensCacheKeyBase: string;
  activeProfileKey: string;
  cookieName: string;
  workspaceMatching: ResolvedWorkspaceMatchingConfig;
}

function resolveWorkspaceMatching(raw?: WorkspaceMatchingConfig): ResolvedWorkspaceMatchingConfig {
  const aliases: Record<string, string> = {};
  if (raw?.aliases) {
    for (const [k, v] of Object.entries(raw.aliases)) {
      const key = k.trim().toLowerCase();
      const val = v.trim();
      if (key && val) aliases[key] = val;
    }
  }
  return {
    mode: raw?.mode === 'first-segment' ? 'first-segment' : 'nested',
    rootSlug: raw?.rootSlug?.trim() || null,
    sharedPaths: (raw?.sharedPaths ?? []).map((p) => (p.startsWith('/') ? p : `/${p}`)),
    queryParams: raw?.queryParams ?? [],
    sessionStorageKey: raw?.sessionStorageKey?.trim() || null,
    sharedFallbackSlug: raw?.sharedFallbackSlug?.trim() || null,
    aliases,
  };
}

export function resolveThemeConfig(config?: ThemeSystemConfig): ResolvedThemeSystemConfig {
  const presets = config?.presets?.length ? config.presets : BUILT_IN_PRESETS;
  const defaultPresetId = config?.defaultPresetId ?? presets[0]?.id ?? 'studio-neutral';
  const defaultMode = config?.defaultMode ?? 'auto';
  const defaultRules = config?.defaultRules ?? [];
  const profiles = config?.profiles?.length
    ? config.profiles
    : [createFullAccessEntitlement({ presets, defaultPresetId, defaultMode })];
  const defaultProfileId =
    config?.defaultProfileId && profiles.some((p) => p.userId === config.defaultProfileId)
      ? config.defaultProfileId
      : (profiles[0]?.userId ?? DEFAULT_PROFILE_ID);
  const prefix = (config?.storagePrefix ?? 'tm').replace(/[^a-zA-Z0-9_-]/g, '') || 'tm';

  return {
    presets,
    defaultPresetId,
    defaultMode,
    defaultRules,
    profiles,
    defaultProfileId,
    storageKeyBase: `${prefix}_theme_store_v1`,
    tokensCacheKeyBase: `${prefix}_tokens_cache_v2`,
    activeProfileKey: `${prefix}_active_profile_v1`,
    cookieName: `${prefix}_state`,
    workspaceMatching: resolveWorkspaceMatching(config?.workspaceMatching),
  };
}
