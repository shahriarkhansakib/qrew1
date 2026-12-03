import { BUILT_IN_PRESETS } from './presets';
import type {
  ColorModePreference,
  ThemeCapabilities,
  ThemePreset,
  UserThemeEntitlement,
} from './types';

export const DEFAULT_PROFILE_ID = 'default';

export function createFullAccessEntitlement(options?: {
  userId?: string;
  displayName?: string;
  planLabel?: string;
  presets?: ThemePreset[];
  defaultPresetId?: string;
  defaultMode?: ColorModePreference;
  maxCustomPresets?: number;
}): UserThemeEntitlement {
  const presets = options?.presets?.length ? options.presets : BUILT_IN_PRESETS;
  return {
    userId: options?.userId ?? DEFAULT_PROFILE_ID,
    displayName: options?.displayName ?? 'Default User',
    planLabel: options?.planLabel ?? 'Full Access',
    defaultPresetId: options?.defaultPresetId ?? presets[0]?.id ?? 'studio-neutral',
    defaultMode: options?.defaultMode ?? 'auto',
    provisionedPresets: presets,
    customizationLevel: 'full-tokens',
    allowModeSwitch: true,
    allowRouteRules: true,
    maxCustomPresets: options?.maxCustomPresets ?? 50,
  };
}

export function getUserProfileById(
  userId: string | null | undefined,
  profiles?: UserThemeEntitlement[],
): UserThemeEntitlement {
  const list = profiles?.length ? profiles : [createFullAccessEntitlement()];
  return (
    list.find((profile) => profile.userId === userId) ?? list[0] ?? createFullAccessEntitlement()
  );
}

export function deriveCapabilities(entitlement: UserThemeEntitlement): ThemeCapabilities {
  const {
    customizationLevel,
    allowModeSwitch,
    allowRouteRules,
    maxCustomPresets,
    provisionedPresets,
  } = entitlement;

  return {
    canSwitchPreset:
      customizationLevel !== 'locked' &&
      (provisionedPresets.length > 1 ||
        customizationLevel === 'seed-builder' ||
        customizationLevel === 'full-tokens'),
    canSwitchMode: customizationLevel !== 'locked' && allowModeSwitch,
    canUseSeedBuilder:
      customizationLevel === 'seed-builder' || customizationLevel === 'full-tokens',
    canEditRawTokens: customizationLevel === 'full-tokens',
    canManageRules: customizationLevel !== 'locked' && allowRouteRules,
    maxCustomPresets:
      customizationLevel === 'seed-builder' || customizationLevel === 'full-tokens'
        ? maxCustomPresets
        : 0,
  };
}
