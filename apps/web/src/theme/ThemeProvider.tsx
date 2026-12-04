'use client';

import type React from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { type ResolvedThemeSystemConfig, resolveThemeConfig } from './config';
import { deriveCapabilities, getUserProfileById } from './entitlements';
import { resolveThemeForPath } from './resolver';
import {
  getDefaultStoreForUser,
  getUserStorageKey,
  getUserTokensCacheKey,
  loadActiveProfileId,
  loadThemeStore,
  saveActiveProfileId,
  saveThemeStore,
} from './storage';
import type {
  ColorModePreference,
  ResolvedMode,
  SemanticTokens,
  StudioPreviewState,
  ThemeCapabilities,
  ThemePreset,
  ThemeRule,
  ThemeStoreState,
  ThemeSystemConfig,
  UserThemeEntitlement,
} from './types';

export interface ThemeContextValue {
  mounted: boolean;
  pathname: string;
  resolvedWorkspace: string | null;
  entitlement: UserThemeEntitlement;
  capabilities: ThemeCapabilities;
  availableProfiles: UserThemeEntitlement[];
  state: ThemeStoreState;
  defaultRules: ThemeRule[];
  allPresets: ThemePreset[];
  activePreset: ThemePreset;
  modePreference: ColorModePreference;
  resolvedMode: ResolvedMode;
  tokens: SemanticTokens;
  matchedRule: ThemeRule | null;
  source: 'studio-preview' | 'rule' | 'global' | 'fallback';
  studioPreview: StudioPreviewState;
  prefersReducedMotion: boolean;

  setActiveProfile: (userId: string) => void;
  setGlobalPreset: (presetId: string) => void;
  setGlobalMode: (mode: ColorModePreference) => void;
  saveCustomPreset: (preset: ThemePreset) => void;
  deleteCustomPreset: (presetId: string) => void;
  duplicatePreset: (presetId: string, customName?: string) => ThemePreset | null;

  upsertRule: (rule: ThemeRule) => void;
  deleteRule: (ruleId: string) => void;
  toggleRule: (ruleId: string) => void;
  resetRulesToDefault: () => void;

  setStudioPreview: (preview: StudioPreviewState) => void;
  clearStudioPreview: () => void;
  resetAllThemeData: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const storeListeners = new Set<() => void>();
const profileSnapshotCache = new Map<string, { raw: string | null; value: string }>();
const storeSnapshotCache = new Map<string, { raw: string | null; value: ThemeStoreState }>();

function getProfileSnapshot(
  resolvedConfig: ResolvedThemeSystemConfig,
  config?: ThemeSystemConfig,
): string {
  if (typeof window === 'undefined') return resolvedConfig.defaultProfileId;
  try {
    const key = resolvedConfig.activeProfileKey;
    const raw = window.localStorage.getItem(key);
    const cached = profileSnapshotCache.get(key);
    if (!cached || cached.raw !== raw) {
      const value = loadActiveProfileId(config);
      profileSnapshotCache.set(key, { raw, value });
      return value;
    }
    return cached.value;
  } catch {
    return resolvedConfig.defaultProfileId;
  }
}

function getStoreSnapshot(
  resolvedConfig: ResolvedThemeSystemConfig,
  config?: ThemeSystemConfig,
): ThemeStoreState {
  if (typeof window === 'undefined') {
    return getDefaultStoreForUser(resolvedConfig.defaultProfileId, config);
  }
  const profileId = getProfileSnapshot(resolvedConfig, config);
  const storageKey = getUserStorageKey(profileId, config);
  try {
    const raw = window.localStorage.getItem(storageKey);
    const cached = storeSnapshotCache.get(storageKey);
    if (!cached || cached.raw !== raw) {
      const value = loadThemeStore(profileId, config);
      storeSnapshotCache.set(storageKey, { raw, value });
      return value;
    }
    return cached.value;
  } catch {
    return getDefaultStoreForUser(profileId, config);
  }
}

function subscribeToStore(callback: () => void): () => void {
  storeListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (
      e.key === null ||
      e.key.includes('_theme_store_v1') ||
      e.key.includes('_active_profile_v1')
    ) {
      profileSnapshotCache.clear();
      storeSnapshotCache.clear();
      callback();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    storeListeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

function notifyStoreListeners(): void {
  for (const listener of storeListeners) {
    listener();
  }
}

function subscribeMounted(): () => void {
  return () => {};
}

function subscribeBrowserPathname(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('popstate', callback);
  return () => window.removeEventListener('popstate', callback);
}

function getBrowserPathname(): string {
  return typeof window !== 'undefined' ? window.location.pathname || '/' : '/';
}

function getBrowserSearch(): string {
  return typeof window !== 'undefined' ? window.location.search || '' : '';
}

function readSessionWorkspace(key: string | null): string | null {
  if (!key || typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(key)?.trim() || null;
  } catch {
    return null;
  }
}

function subscribeMediaQuery(query: string): (cb: () => void) => () => void {
  return (callback: () => void) => {
    if (typeof window === 'undefined' || !window.matchMedia) return () => {};
    const mq = window.matchMedia(query);
    mq.addEventListener('change', callback);
    return () => mq.removeEventListener('change', callback);
  };
}

const subscribeDarkMedia = subscribeMediaQuery('(prefers-color-scheme: dark)');
const subscribeMotionMedia = subscribeMediaQuery('(prefers-reduced-motion: reduce)');

function diffTokens(prev: SemanticTokens | null, next: SemanticTokens): boolean {
  if (!prev) return true;
  for (const [key, value] of Object.entries(next) as Array<[keyof SemanticTokens, string]>) {
    if (prev[key] !== value) return true;
  }
  return false;
}

function applyTokensToDocument(
  presetId: string,
  mode: ResolvedMode,
  source: string,
  tokens: SemanticTokens,
  prev: {
    presetId: string;
    mode: ResolvedMode;
    source: string;
    tokens: SemanticTokens;
  } | null,
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const modeChanged = !prev || prev.mode !== mode;
  const tokensChanged = diffTokens(prev?.tokens ?? null, tokens);
  const attrsChanged = !prev || prev.presetId !== presetId || modeChanged || prev.source !== source;

  if (!attrsChanged && !tokensChanged) {
    return;
  }

  const suppressTransitions = prev !== null && (modeChanged || tokensChanged);
  if (suppressTransitions) {
    root.setAttribute('data-theme-switching', 'true');
  }

  if (attrsChanged) {
    root.setAttribute('data-mode', mode);
    root.setAttribute('data-preset', presetId);
    root.setAttribute('data-theme-source', source);
    root.style.colorScheme = mode;
  }

  if (tokensChanged) {
    const prevTokens = prev?.tokens;
    for (const [key, value] of Object.entries(tokens) as Array<[keyof SemanticTokens, string]>) {
      if (!prevTokens || prevTokens[key] !== value) {
        root.style.setProperty(key, value);
      }
    }

    if (!prevTokens || prevTokens['--bg-canvas'] !== tokens['--bg-canvas']) {
      const themeColorMeta = document.querySelector('meta[name="theme-color"]');
      if (themeColorMeta) {
        themeColorMeta.setAttribute('content', tokens['--bg-canvas']);
      }
    }
  }

  if (suppressTransitions) {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.removeAttribute('data-theme-switching');
      });
    });
  }
}

export interface ThemeProviderProps {
  children: React.ReactNode;
  /** Current route pathname for route/workspace rule matching (defaults to browser pathname). */
  pathname?: string;
  /** Current query string (e.g. `?ws=tenant`) for shared route workspace matching. */
  search?: string;
  /** Optional app-specific presets, default rules, profiles, and storage namespace. */
  config?: ThemeSystemConfig;
  /** Optional externally managed store state (e.g. merged template defaults + personal overrides). */
  controlledState?: ThemeStoreState;
  /** Optional external capability overrides (e.g. per-tenant feature checkboxes). */
  capabilitiesOverride?: Partial<ThemeCapabilities>;
  /** Optional provisioned preset pool override (e.g. presets bundled into active tenant package). */
  provisionedPresetsOverride?: ThemePreset[];
  /** Optional fallback preset ID override when preset switching is locked. */
  defaultPresetIdOverride?: string;
  /** Optional fallback color mode override when mode switching is locked. */
  defaultModeOverride?: ColorModePreference;
}

export function ThemeProvider({
  children,
  pathname: pathnameProp,
  search: searchProp,
  config,
  controlledState,
  capabilitiesOverride,
  provisionedPresetsOverride,
  defaultPresetIdOverride,
  defaultModeOverride,
}: ThemeProviderProps) {
  const resolvedConfig = useMemo(() => resolveThemeConfig(config), [config]);
  const browserPathname = useSyncExternalStore(
    subscribeBrowserPathname,
    getBrowserPathname,
    () => '/',
  );
  const browserSearch = useSyncExternalStore(subscribeBrowserPathname, getBrowserSearch, () => '');
  const pathname = pathnameProp ?? browserPathname;
  const search = searchProp ?? browserSearch;

  const mounted = useSyncExternalStore(
    subscribeMounted,
    () => true,
    () => false,
  );

  const serverDefaultStore = useMemo(
    () => getDefaultStoreForUser(resolvedConfig.defaultProfileId, config),
    [resolvedConfig.defaultProfileId, config],
  );

  const activeProfileId = useSyncExternalStore(
    subscribeToStore,
    () => getProfileSnapshot(resolvedConfig, config),
    () => resolvedConfig.defaultProfileId,
  );
  const storedState = useSyncExternalStore(
    subscribeToStore,
    () => getStoreSnapshot(resolvedConfig, config),
    () => serverDefaultStore,
  );
  const state = controlledState ?? storedState;
  const systemPrefersDark = useSyncExternalStore(
    subscribeDarkMedia,
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches),
    () => false,
  );
  const prefersReducedMotion = useSyncExternalStore(
    subscribeMotionMedia,
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
    () => false,
  );

  const [studioPreview, setStudioPreviewState] = useState<StudioPreviewState>({
    active: false,
    preset: null,
  });

  const lastAppliedRef = useRef<{
    presetId: string;
    mode: ResolvedMode;
    source: string;
    tokens: SemanticTokens;
  } | null>(null);

  const entitlement = useMemo(
    () => getUserProfileById(activeProfileId, resolvedConfig.profiles),
    [activeProfileId, resolvedConfig.profiles],
  );
  const capabilities = useMemo(
    () => ({ ...deriveCapabilities(entitlement), ...capabilitiesOverride }),
    [entitlement, capabilitiesOverride],
  );

  const sessionWorkspace = mounted
    ? readSessionWorkspace(resolvedConfig.workspaceMatching.sessionStorageKey)
    : null;

  const resolved = useMemo(
    () =>
      resolveThemeForPath({
        pathname,
        state,
        systemPrefersDark,
        studioPreview,
        entitlement,
        workspaceMatching: resolvedConfig.workspaceMatching,
        search,
        sessionWorkspace,
        provisionedPresetsOverride,
        defaultPresetIdOverride,
        defaultModeOverride,
        capabilitiesOverride,
      }),
    [
      pathname,
      state,
      systemPrefersDark,
      studioPreview,
      entitlement,
      resolvedConfig.workspaceMatching,
      search,
      sessionWorkspace,
      provisionedPresetsOverride,
      defaultPresetIdOverride,
      defaultModeOverride,
      capabilitiesOverride,
    ],
  );

  useEffect(() => {
    if (!mounted) return;
    applyTokensToDocument(
      resolved.preset.id,
      resolved.resolvedMode,
      resolved.source,
      resolved.tokens,
      lastAppliedRef.current,
    );
    lastAppliedRef.current = {
      presetId: resolved.preset.id,
      mode: resolved.resolvedMode,
      source: resolved.source,
      tokens: resolved.tokens,
    };

    // Reconcile pre-paint tokens cache after cache-version upgrades or external store hydration
    if (!controlledState && capabilities.canUseSeedBuilder && state.customPresets.length > 0) {
      try {
        const tokensKey = getUserTokensCacheKey(activeProfileId, config);
        if (window.localStorage.getItem(tokensKey) === null) {
          saveThemeStore(state, activeProfileId, config);
        }
      } catch {
        // Ignore storage restrictions
      }
    }
  }, [
    mounted,
    resolved,
    controlledState,
    capabilities.canUseSeedBuilder,
    state,
    activeProfileId,
    config,
  ]);

  const commitStore = useCallback(
    (updater: (prev: ThemeStoreState) => ThemeStoreState) => {
      const profileId = getProfileSnapshot(resolvedConfig, config);
      const next = updater(getStoreSnapshot(resolvedConfig, config));
      saveThemeStore(next, profileId, config);
      const storageKey = getUserStorageKey(profileId, config);
      try {
        const raw = window.localStorage.getItem(storageKey);
        storeSnapshotCache.set(storageKey, { raw, value: next });
      } catch {
        storeSnapshotCache.set(storageKey, { raw: null, value: next });
      }
      notifyStoreListeners();
    },
    [resolvedConfig, config],
  );

  const setActiveProfile = useCallback(
    (userId: string) => {
      setStudioPreviewState({ active: false, preset: null });
      const safeProfile = getUserProfileById(userId, resolvedConfig.profiles);
      saveActiveProfileId(safeProfile.userId, config);
      try {
        const raw = window.localStorage.getItem(resolvedConfig.activeProfileKey);
        profileSnapshotCache.set(resolvedConfig.activeProfileKey, {
          raw,
          value: safeProfile.userId,
        });
      } catch {
        profileSnapshotCache.set(resolvedConfig.activeProfileKey, {
          raw: null,
          value: safeProfile.userId,
        });
      }
      const nextStore = getStoreSnapshot(resolvedConfig, config);
      saveThemeStore(nextStore, safeProfile.userId, config);
      notifyStoreListeners();
    },
    [resolvedConfig, config],
  );

  const setGlobalPreset = useCallback(
    (presetId: string) => {
      if (!capabilities.canSwitchPreset) return;
      commitStore((prev) => ({ ...prev, globalPresetId: presetId }));
    },
    [capabilities.canSwitchPreset, commitStore],
  );

  const setGlobalMode = useCallback(
    (globalMode: ColorModePreference) => {
      if (!capabilities.canSwitchMode) return;
      commitStore((prev) => ({ ...prev, globalMode }));
    },
    [capabilities.canSwitchMode, commitStore],
  );

  const saveCustomPreset = useCallback(
    (preset: ThemePreset) => {
      if (!capabilities.canUseSeedBuilder) return;
      const now = new Date().toISOString();
      const safePreset: ThemePreset = {
        ...preset,
        isBuiltIn: false,
        overrides: capabilities.canEditRawTokens ? preset.overrides : undefined,
        updatedAt: now,
        createdAt: preset.createdAt || now,
      };
      commitStore((prev) => {
        const exists = prev.customPresets.some((p) => p.id === safePreset.id);
        if (!exists && prev.customPresets.length >= capabilities.maxCustomPresets) {
          return prev;
        }
        const customPresets = exists
          ? prev.customPresets.map((p) => (p.id === safePreset.id ? safePreset : p))
          : [...prev.customPresets, safePreset];
        return { ...prev, customPresets };
      });
    },
    [
      capabilities.canUseSeedBuilder,
      capabilities.canEditRawTokens,
      capabilities.maxCustomPresets,
      commitStore,
    ],
  );

  const deleteCustomPreset = useCallback(
    (presetId: string) => {
      if (!capabilities.canUseSeedBuilder) return;
      commitStore((prev) => {
        const customPresets = prev.customPresets.filter((p) => p.id !== presetId);
        const globalPresetId =
          prev.globalPresetId === presetId ? entitlement.defaultPresetId : prev.globalPresetId;
        const rules = prev.rules.map((r) =>
          r.presetId === presetId ? { ...r, presetId: entitlement.defaultPresetId } : r,
        );
        return { ...prev, customPresets, globalPresetId, rules };
      });
    },
    [capabilities.canUseSeedBuilder, entitlement.defaultPresetId, commitStore],
  );

  const duplicatePreset = useCallback(
    (presetId: string, customName?: string): ThemePreset | null => {
      if (!capabilities.canUseSeedBuilder) return null;
      const all = [...entitlement.provisionedPresets, ...state.customPresets];
      const source = all.find((p) => p.id === presetId);
      if (!source) return null;
      const now = new Date().toISOString();
      const newPreset: ThemePreset = {
        ...structuredClone(source),
        id: `custom-${source.id.replace(/^custom-/, '')}-${Date.now().toString(36)}`,
        name: customName?.trim() || `${source.name} Copy`,
        isBuiltIn: false,
        basedOnId: source.id,
        overrides: capabilities.canEditRawTokens ? source.overrides : undefined,
        createdAt: now,
        updatedAt: now,
      };
      saveCustomPreset(newPreset);
      return newPreset;
    },
    [
      capabilities.canUseSeedBuilder,
      capabilities.canEditRawTokens,
      entitlement.provisionedPresets,
      state.customPresets,
      saveCustomPreset,
    ],
  );

  const upsertRule = useCallback(
    (rule: ThemeRule) => {
      if (!capabilities.canManageRules) return;
      commitStore((prev) => {
        const exists = prev.rules.some((r) => r.id === rule.id);
        const rules = exists
          ? prev.rules.map((r) => (r.id === rule.id ? rule : r))
          : [...prev.rules, rule];
        return { ...prev, rules };
      });
    },
    [capabilities.canManageRules, commitStore],
  );

  const deleteRule = useCallback(
    (ruleId: string) => {
      if (!capabilities.canManageRules) return;
      commitStore((prev) => ({
        ...prev,
        rules: prev.rules.filter((r) => r.id !== ruleId),
      }));
    },
    [capabilities.canManageRules, commitStore],
  );

  const toggleRule = useCallback(
    (ruleId: string) => {
      if (!capabilities.canManageRules) return;
      commitStore((prev) => ({
        ...prev,
        rules: prev.rules.map((r) => (r.id === ruleId ? { ...r, enabled: !r.enabled } : r)),
      }));
    },
    [capabilities.canManageRules, commitStore],
  );

  const resetRulesToDefault = useCallback(() => {
    if (!capabilities.canManageRules) return;
    commitStore((prev) => ({ ...prev, rules: resolvedConfig.defaultRules }));
  }, [capabilities.canManageRules, commitStore, resolvedConfig.defaultRules]);

  const setStudioPreview = useCallback(
    (preview: StudioPreviewState) => {
      if (!capabilities.canUseSeedBuilder) return;
      setStudioPreviewState(preview);
    },
    [capabilities.canUseSeedBuilder],
  );

  const clearStudioPreview = useCallback(() => {
    setStudioPreviewState({ active: false, preset: null });
  }, []);

  const resetAllThemeData = useCallback(() => {
    setStudioPreviewState({ active: false, preset: null });
    commitStore(() => getDefaultStoreForUser(activeProfileId, config));
  }, [activeProfileId, commitStore, config]);

  const value: ThemeContextValue = useMemo(
    () => ({
      mounted,
      pathname,
      resolvedWorkspace: resolved.resolvedWorkspace,
      entitlement,
      capabilities,
      availableProfiles: resolvedConfig.profiles,
      state,
      defaultRules: resolvedConfig.defaultRules,
      allPresets: resolved.allPresets,
      activePreset: resolved.preset,
      modePreference: resolved.modePreference,
      resolvedMode: resolved.resolvedMode,
      tokens: resolved.tokens,
      matchedRule: resolved.matchedRule,
      source: resolved.source,
      studioPreview,
      prefersReducedMotion,
      setActiveProfile,
      setGlobalPreset,
      setGlobalMode,
      saveCustomPreset,
      deleteCustomPreset,
      duplicatePreset,
      upsertRule,
      deleteRule,
      toggleRule,
      resetRulesToDefault,
      setStudioPreview,
      clearStudioPreview,
      resetAllThemeData,
    }),
    [
      mounted,
      pathname,
      entitlement,
      capabilities,
      resolvedConfig.profiles,
      resolvedConfig.defaultRules,
      state,
      resolved,
      studioPreview,
      prefersReducedMotion,
      setActiveProfile,
      setGlobalPreset,
      setGlobalMode,
      saveCustomPreset,
      deleteCustomPreset,
      duplicatePreset,
      upsertRule,
      deleteRule,
      toggleRule,
      resetRulesToDefault,
      setStudioPreview,
      clearStudioPreview,
      resetAllThemeData,
    ],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
