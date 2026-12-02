import { resolveThemeConfig } from './config';
import { DEFAULT_PROFILE_ID, deriveCapabilities, getUserProfileById } from './entitlements';
import { generatePresetTokens } from './generator';
import type {
  BorderEmphasis,
  ColorModePreference,
  ContrastLevel,
  RadiusStyle,
  SemanticTokens,
  ShadowStyle,
  ThemePreset,
  ThemeRule,
  ThemeStoreState,
  ThemeSystemConfig,
} from './types';

export const STORAGE_KEY = 'tm_theme_store_v1';
export const TOKENS_CACHE_KEY = 'tm_tokens_cache_v2';
export const ACTIVE_PROFILE_KEY = 'tm_active_profile_v1';
export const COOKIE_NAME = 'tm_state';

const VALID_MODES = new Set<ColorModePreference>(['auto', 'light', 'dark']);
const VALID_RADIUS = new Set<RadiusStyle>(['sharp', 'rounded', 'pill']);
const VALID_SHADOW = new Set<ShadowStyle>(['flat', 'subtle', 'elevated']);
const VALID_CONTRAST = new Set<ContrastLevel>(['soft', 'balanced', 'crisp']);
const VALID_BORDER = new Set<BorderEmphasis>(['subtle', 'normal', 'strong']);

export function getUserStorageKey(
  userId: string = DEFAULT_PROFILE_ID,
  config?: ThemeSystemConfig,
): string {
  const resolved = resolveThemeConfig(config);
  return userId === resolved.defaultProfileId
    ? resolved.storageKeyBase
    : `${resolved.storageKeyBase}:${userId}`;
}

export function getUserTokensCacheKey(
  userId: string = DEFAULT_PROFILE_ID,
  config?: ThemeSystemConfig,
): string {
  const resolved = resolveThemeConfig(config);
  return userId === resolved.defaultProfileId
    ? resolved.tokensCacheKeyBase
    : `${resolved.tokensCacheKeyBase}:${userId}`;
}

export function getDefaultStoreForUser(
  userId: string = DEFAULT_PROFILE_ID,
  config?: ThemeSystemConfig,
): ThemeStoreState {
  const resolved = resolveThemeConfig(config);
  const profile = getUserProfileById(userId, resolved.profiles);
  return {
    version: 1,
    globalPresetId: profile.defaultPresetId,
    globalMode: profile.defaultMode,
    customPresets: [],
    rules: profile.allowRouteRules ? resolved.defaultRules : [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeNumber(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function sanitizeOverrides(raw: unknown): Partial<SemanticTokens> | undefined {
  if (!isRecord(raw)) return undefined;
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k.startsWith('--') && typeof v === 'string' && v.trim().length > 0 && v.length <= 160) {
      result[k] = v.trim();
    }
  }
  return Object.keys(result).length > 0 ? (result as Partial<SemanticTokens>) : undefined;
}

export function sanitizePreset(raw: unknown): ThemePreset | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.name !== 'string' || raw.name.trim().length === 0) return null;
  if (!isRecord(raw.seeds)) return null;

  const accentRaw = isRecord(raw.seeds.accent) ? raw.seeds.accent : null;
  const neutralRaw = isRecord(raw.seeds.neutral) ? raw.seeds.neutral : null;
  const surfaceRaw = isRecord(raw.seeds.surfaceStyle) ? raw.seeds.surfaceStyle : null;
  if (!accentRaw || !neutralRaw) return null;

  const statusRaw = isRecord(raw.seeds.status) ? raw.seeds.status : undefined;
  const overridesRaw = isRecord(raw.overrides) ? raw.overrides : undefined;

  const now = new Date().toISOString();
  const id =
    typeof raw.id === 'string' && raw.id.trim().length > 0
      ? raw.id.trim().slice(0, 80)
      : `custom-${Date.now()}`;

  return {
    id,
    name: raw.name.trim().slice(0, 60),
    description:
      typeof raw.description === 'string'
        ? raw.description.trim().slice(0, 200)
        : 'Custom user preset',
    isBuiltIn: false,
    basedOnId: typeof raw.basedOnId === 'string' ? raw.basedOnId : undefined,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
    seeds: {
      accent: {
        hue: sanitizeNumber(accentRaw.hue, 255, 0, 360),
        chroma: sanitizeNumber(accentRaw.chroma, 0.18, 0.02, 0.28),
      },
      neutral: {
        hue: sanitizeNumber(neutralRaw.hue, 255, 0, 360),
        chroma: sanitizeNumber(neutralRaw.chroma, 0.012, 0, 0.06),
        contrast: VALID_CONTRAST.has(neutralRaw.contrast as ContrastLevel)
          ? (neutralRaw.contrast as ContrastLevel)
          : 'balanced',
      },
      status: statusRaw
        ? {
            successHue:
              typeof statusRaw.successHue === 'number'
                ? sanitizeNumber(statusRaw.successHue, 150, 0, 360)
                : undefined,
            warningHue:
              typeof statusRaw.warningHue === 'number'
                ? sanitizeNumber(statusRaw.warningHue, 78, 0, 360)
                : undefined,
            dangerHue:
              typeof statusRaw.dangerHue === 'number'
                ? sanitizeNumber(statusRaw.dangerHue, 25, 0, 360)
                : undefined,
            infoHue:
              typeof statusRaw.infoHue === 'number'
                ? sanitizeNumber(statusRaw.infoHue, 242, 0, 360)
                : undefined,
          }
        : undefined,
      surfaceStyle: {
        radius:
          surfaceRaw && VALID_RADIUS.has(surfaceRaw.radius as RadiusStyle)
            ? (surfaceRaw.radius as RadiusStyle)
            : 'rounded',
        shadow:
          surfaceRaw && VALID_SHADOW.has(surfaceRaw.shadow as ShadowStyle)
            ? (surfaceRaw.shadow as ShadowStyle)
            : 'subtle',
        borderEmphasis:
          surfaceRaw && VALID_BORDER.has(surfaceRaw.borderEmphasis as BorderEmphasis)
            ? (surfaceRaw.borderEmphasis as BorderEmphasis)
            : 'normal',
      },
    },
    overrides: overridesRaw
      ? {
          light: sanitizeOverrides(overridesRaw.light),
          dark: sanitizeOverrides(overridesRaw.dark),
        }
      : undefined,
  };
}

function sanitizeRule(raw: unknown): ThemeRule | null {
  if (!isRecord(raw)) return null;
  if (
    typeof raw.id !== 'string' ||
    typeof raw.pattern !== 'string' ||
    typeof raw.presetId !== 'string'
  ) {
    return null;
  }

  const matchType =
    raw.matchType === 'workspace' ||
    raw.matchType === 'glob' ||
    raw.matchType === 'prefix' ||
    raw.matchType === 'exact'
      ? raw.matchType
      : null;
  if (!matchType) return null;

  const mode =
    raw.mode === 'inherit' || VALID_MODES.has(raw.mode as ColorModePreference)
      ? (raw.mode as ThemeRule['mode'])
      : 'inherit';

  return {
    id: raw.id.slice(0, 80),
    label: typeof raw.label === 'string' ? raw.label.slice(0, 80) : raw.pattern.slice(0, 80),
    matchType,
    pattern: raw.pattern.slice(0, 120),
    presetId: raw.presetId.slice(0, 80),
    mode,
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : true,
  };
}

export function sanitizeStoreState(
  raw: unknown,
  fallbackUserId?: string,
  config?: ThemeSystemConfig,
): ThemeStoreState {
  const resolved = resolveThemeConfig(config);
  const userId = fallbackUserId ?? resolved.defaultProfileId;
  const defaults = getDefaultStoreForUser(userId, config);
  if (!isRecord(raw)) return defaults;

  const profile = getUserProfileById(userId, resolved.profiles);
  const reservedIds = new Set([
    ...resolved.presets.map((b) => b.id),
    ...profile.provisionedPresets.map((p) => p.id),
  ]);

  const customPresets: ThemePreset[] = Array.isArray(raw.customPresets)
    ? raw.customPresets
        .map(sanitizePreset)
        .filter((p): p is ThemePreset => p !== null)
        .filter((p) => !reservedIds.has(p.id))
    : [];

  const rules: ThemeRule[] = Array.isArray(raw.rules)
    ? raw.rules.map(sanitizeRule).filter((r): r is ThemeRule => r !== null)
    : defaults.rules;

  const globalMode = VALID_MODES.has(raw.globalMode as ColorModePreference)
    ? (raw.globalMode as ColorModePreference)
    : defaults.globalMode;

  const globalPresetId =
    typeof raw.globalPresetId === 'string' && raw.globalPresetId.trim().length > 0
      ? raw.globalPresetId
      : defaults.globalPresetId;

  return {
    version: 1,
    globalPresetId,
    globalMode,
    customPresets,
    rules,
  };
}

export function loadActiveProfileId(config?: ThemeSystemConfig): string {
  const resolved = resolveThemeConfig(config);
  if (typeof window === 'undefined') return resolved.defaultProfileId;
  try {
    const raw = window.localStorage.getItem(resolved.activeProfileKey);
    return raw ? getUserProfileById(raw, resolved.profiles).userId : resolved.defaultProfileId;
  } catch {
    return resolved.defaultProfileId;
  }
}

export function saveActiveProfileId(userId: string, config?: ThemeSystemConfig): void {
  const resolved = resolveThemeConfig(config);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(resolved.activeProfileKey, userId);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadThemeStore(userId?: string, config?: ThemeSystemConfig): ThemeStoreState {
  const resolved = resolveThemeConfig(config);
  const activeUserId = userId ?? resolved.defaultProfileId;
  const defaults = getDefaultStoreForUser(activeUserId, config);
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(getUserStorageKey(activeUserId, config));
    if (!raw) return defaults;
    const parsed: unknown = JSON.parse(raw);
    return sanitizeStoreState(parsed, activeUserId, config);
  } catch {
    return defaults;
  }
}

export function saveThemeStore(
  state: ThemeStoreState,
  userId?: string,
  config?: ThemeSystemConfig,
): void {
  const resolved = resolveThemeConfig(config);
  const activeUserId = userId ?? resolved.defaultProfileId;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getUserStorageKey(activeUserId, config), JSON.stringify(state));

    const profile = getUserProfileById(activeUserId, resolved.profiles);
    const capabilities = deriveCapabilities(profile);
    const tokensCacheKey = getUserTokensCacheKey(activeUserId, config);
    const legacyTokensKey = tokensCacheKey.replace('_tokens_cache_v2', '_tokens_cache_v1');
    if (legacyTokensKey !== tokensCacheKey) {
      window.localStorage.removeItem(legacyTokensKey);
    }

    if (!capabilities.canUseSeedBuilder || state.customPresets.length === 0) {
      window.localStorage.removeItem(tokensCacheKey);
    } else {
      const referencedIds = new Set<string>();
      if (capabilities.canSwitchPreset) {
        referencedIds.add(state.globalPresetId);
        if (capabilities.canManageRules) {
          for (const rule of state.rules) {
            if (rule.enabled) {
              referencedIds.add(rule.presetId);
            }
          }
        }
      }

      const cache: Record<string, { light: SemanticTokens; dark: SemanticTokens }> = {};
      for (const preset of state.customPresets) {
        if (referencedIds.has(preset.id)) {
          cache[preset.id] = generatePresetTokens(preset);
        }
      }

      if (Object.keys(cache).length > 0) {
        window.localStorage.setItem(tokensCacheKey, JSON.stringify(cache));
      } else {
        window.localStorage.removeItem(tokensCacheKey);
      }
    }

    const baseCompact = {
      userId: activeUserId,
      globalPresetId: state.globalPresetId,
      globalMode: state.globalMode,
    };
    let encoded = encodeURIComponent(JSON.stringify({ ...baseCompact, rules: state.rules }));
    if (encoded.length >= 3600) {
      encoded = encodeURIComponent(JSON.stringify({ ...baseCompact, rules: [] }));
    }
    if (encoded.length < 3600) {
      document.cookie = `${resolved.cookieName}=${encoded}; Path=/; Max-Age=31536000; SameSite=Lax`;
    }
  } catch {
    // Ignore storage quota / private-browsing errors cleanly
  }
}

export function exportThemePresetJson(preset: ThemePreset): string {
  const payload = {
    schema: 'thememachine.preset.v1',
    preset: {
      name: preset.name,
      description: preset.description,
      basedOnId: preset.basedOnId ?? preset.id,
      seeds: preset.seeds,
      overrides: preset.overrides ?? {},
    },
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedPresetJson(
  rawJson: string,
): { ok: true; preset: ThemePreset } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!isRecord(parsed)) {
      return { ok: false, error: 'JSON root must be an object.' };
    }
    const candidate = isRecord(parsed.preset) ? parsed.preset : parsed;
    const sanitized = sanitizePreset(candidate);
    if (!sanitized) {
      return {
        ok: false,
        error: 'Invalid preset schema: requires name, seeds.accent, and seeds.neutral.',
      };
    }

    const slug = sanitized.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 28);
    const now = new Date().toISOString();

    return {
      ok: true,
      preset: {
        ...sanitized,
        id: `custom-${slug || 'imported'}-${Date.now().toString(36)}`,
        isBuiltIn: false,
        createdAt: now,
        updatedAt: now,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON syntax.',
    };
  }
}
