import type { ThemePreset, ThemeRule, ThemeStoreState } from './types';

export const BUILT_IN_PRESETS: ThemePreset[] = [
  {
    id: 'studio-neutral',
    name: 'Studio Neutral',
    description: 'Balanced slate-neutral surfaces with an indigo-blue interactive accent.',
    isBuiltIn: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    seeds: {
      accent: { hue: 255, chroma: 0.19 },
      neutral: { hue: 255, chroma: 0.012, contrast: 'balanced' },
      surfaceStyle: { radius: 'rounded', shadow: 'subtle', borderEmphasis: 'normal' },
    },
  },
  {
    id: 'nordic-slate',
    name: 'Nordic Slate',
    description: 'Cool steel surfaces paired with crisp arctic cobalt controls.',
    isBuiltIn: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    seeds: {
      accent: { hue: 222, chroma: 0.18 },
      neutral: { hue: 230, chroma: 0.022, contrast: 'balanced' },
      surfaceStyle: { radius: 'rounded', shadow: 'subtle', borderEmphasis: 'normal' },
    },
  },
  {
    id: 'warm-paper',
    name: 'Warm Paper',
    description: 'Editorial ivory and stone neutrals with a terracotta-amber accent.',
    isBuiltIn: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    seeds: {
      accent: { hue: 36, chroma: 0.17 },
      neutral: { hue: 72, chroma: 0.018, contrast: 'soft' },
      surfaceStyle: { radius: 'rounded', shadow: 'subtle', borderEmphasis: 'subtle' },
    },
  },
  {
    id: 'emerald-canopy',
    name: 'Emerald Canopy',
    description: 'Botanical emerald accents over subtle sage-tinted surfaces.',
    isBuiltIn: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    seeds: {
      accent: { hue: 156, chroma: 0.17 },
      neutral: { hue: 162, chroma: 0.014, contrast: 'balanced' },
      surfaceStyle: { radius: 'rounded', shadow: 'elevated', borderEmphasis: 'normal' },
    },
  },
  {
    id: 'midnight-violet',
    name: 'Midnight Violet',
    description: 'Expressive plum-tinted surfaces with vibrant iris highlights.',
    isBuiltIn: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    seeds: {
      accent: { hue: 294, chroma: 0.2 },
      neutral: { hue: 288, chroma: 0.02, contrast: 'balanced' },
      surfaceStyle: { radius: 'pill', shadow: 'elevated', borderEmphasis: 'normal' },
    },
  },
  {
    id: 'high-contrast',
    name: 'High Contrast',
    description: 'Sharp geometry, crisp neutral contrast, and reinforced borders.',
    isBuiltIn: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    seeds: {
      accent: { hue: 245, chroma: 0.21 },
      neutral: { hue: 245, chroma: 0.005, contrast: 'crisp' },
      surfaceStyle: { radius: 'sharp', shadow: 'flat', borderEmphasis: 'strong' },
    },
  },
];

export const DEFAULT_RULES: ThemeRule[] = [];

export const DEFAULT_THEME_STORE_STATE: ThemeStoreState = {
  version: 1,
  globalPresetId: 'studio-neutral',
  globalMode: 'auto',
  customPresets: [],
  rules: DEFAULT_RULES,
};
