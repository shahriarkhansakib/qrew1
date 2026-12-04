import {
  contrastRatio,
  formatOklch,
  normalizeHue,
  solveAccentPair,
  solveContrastLightness,
} from './color';
import type {
  BorderEmphasis,
  ContrastAuditItem,
  ContrastLevel,
  RadiusStyle,
  ResolvedMode,
  SemanticTokens,
  ShadowStyle,
  ThemePreset,
} from './types';

function getRadiusTokens(
  style: RadiusStyle,
): Pick<SemanticTokens, '--radius-sm' | '--radius-md' | '--radius-lg'> {
  switch (style) {
    case 'sharp':
      return { '--radius-sm': '0px', '--radius-md': '0px', '--radius-lg': '0px' };
    case 'pill':
      return { '--radius-sm': '16px', '--radius-md': '20px', '--radius-lg': '28px' };
    case 'rounded':
    default:
      return { '--radius-sm': '6px', '--radius-md': '10px', '--radius-lg': '14px' };
  }
}

function getShadowTokens(
  style: ShadowStyle,
  mode: ResolvedMode,
): Pick<SemanticTokens, '--shadow-sm' | '--shadow-md' | '--shadow-lg'> {
  if (style === 'flat') {
    return {
      '--shadow-sm': 'none',
      '--shadow-md': 'none',
      '--shadow-lg': 'none',
    };
  }

  if (mode === 'dark') {
    if (style === 'elevated') {
      return {
        '--shadow-sm': '0 1px 2px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
        '--shadow-md': '0 8px 20px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
        '--shadow-lg': '0 18px 40px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
      };
    }
    return {
      '--shadow-sm': '0 1px 2px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.04)',
      '--shadow-md': '0 4px 12px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
      '--shadow-lg': '0 12px 28px rgba(0, 0, 0, 0.56), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
    };
  }

  if (style === 'elevated') {
    return {
      '--shadow-sm': '0 1px 3px rgba(15, 23, 42, 0.08), 0 1px 2px rgba(15, 23, 42, 0.05)',
      '--shadow-md': '0 8px 22px rgba(15, 23, 42, 0.1), 0 2px 6px rgba(15, 23, 42, 0.05)',
      '--shadow-lg': '0 20px 44px rgba(15, 23, 42, 0.14), 0 6px 14px rgba(15, 23, 42, 0.06)',
    };
  }

  return {
    '--shadow-sm': '0 1px 2px rgba(15, 23, 42, 0.05)',
    '--shadow-md': '0 4px 12px rgba(15, 23, 42, 0.07), 0 1px 3px rgba(15, 23, 42, 0.04)',
    '--shadow-lg': '0 14px 32px rgba(15, 23, 42, 0.1), 0 4px 10px rgba(15, 23, 42, 0.05)',
  };
}

function getNeutralStops(mode: ResolvedMode, contrast: ContrastLevel) {
  if (mode === 'light') {
    switch (contrast) {
      case 'soft':
        return {
          canvasL: 0.955,
          surfaceL: 0.978,
          hoverL: 0.932,
          activeL: 0.905,
          elevatedL: 0.988,
          subtleL: 0.925,
          textPrimaryL: 0.3,
          textSecondaryL: 0.45,
          textMutedL: 0.56,
          minPrimaryContrast: 5.5,
          minSecondaryContrast: 4.5,
          minMutedContrast: 3.1,
        };
      case 'crisp':
        return {
          canvasL: 0.925,
          surfaceL: 1.0,
          hoverL: 0.895,
          activeL: 0.855,
          elevatedL: 1.0,
          subtleL: 0.89,
          textPrimaryL: 0.11,
          textSecondaryL: 0.28,
          textMutedL: 0.4,
          minPrimaryContrast: 12.0,
          minSecondaryContrast: 7.5,
          minMutedContrast: 5.2,
        };
      case 'balanced':
      default:
        return {
          canvasL: 0.965,
          surfaceL: 0.996,
          hoverL: 0.942,
          activeL: 0.912,
          elevatedL: 1.0,
          subtleL: 0.935,
          textPrimaryL: 0.21,
          textSecondaryL: 0.4,
          textMutedL: 0.51,
          minPrimaryContrast: 7.5,
          minSecondaryContrast: 5.0,
          minMutedContrast: 3.6,
        };
    }
  }

  switch (contrast) {
    case 'soft':
      return {
        canvasL: 0.215,
        surfaceL: 0.255,
        hoverL: 0.295,
        activeL: 0.325,
        elevatedL: 0.285,
        subtleL: 0.235,
        textPrimaryL: 0.88,
        textSecondaryL: 0.76,
        textMutedL: 0.67,
        minPrimaryContrast: 5.5,
        minSecondaryContrast: 4.5,
        minMutedContrast: 3.1,
      };
    case 'crisp':
      return {
        canvasL: 0.105,
        surfaceL: 0.165,
        hoverL: 0.22,
        activeL: 0.26,
        elevatedL: 0.205,
        subtleL: 0.135,
        textPrimaryL: 0.995,
        textSecondaryL: 0.88,
        textMutedL: 0.76,
        minPrimaryContrast: 12.0,
        minSecondaryContrast: 7.5,
        minMutedContrast: 5.2,
      };
    case 'balanced':
    default:
      return {
        canvasL: 0.155,
        surfaceL: 0.198,
        hoverL: 0.24,
        activeL: 0.275,
        elevatedL: 0.235,
        subtleL: 0.175,
        textPrimaryL: 0.955,
        textSecondaryL: 0.8,
        textMutedL: 0.68,
        minPrimaryContrast: 7.5,
        minSecondaryContrast: 5.0,
        minMutedContrast: 3.6,
      };
  }
}

function getBorderLightness(mode: ResolvedMode, emphasis: BorderEmphasis) {
  if (mode === 'light') {
    switch (emphasis) {
      case 'subtle':
        return { subtleL: 0.965, defaultL: 0.93, strongL: 0.85 };
      case 'strong':
        return { subtleL: 0.89, defaultL: 0.79, strongL: 0.64 };
      case 'normal':
      default:
        return { subtleL: 0.945, defaultL: 0.89, strongL: 0.78 };
    }
  }
  switch (emphasis) {
    case 'subtle':
      return { subtleL: 0.29, defaultL: 0.37, strongL: 0.52 };
    case 'strong':
      return { subtleL: 0.36, defaultL: 0.48, strongL: 0.66 };
    case 'normal':
    default:
      return { subtleL: 0.32, defaultL: 0.42, strongL: 0.58 };
  }
}

function generateStatusSet(hue: number, chroma: number, mode: ResolvedMode, bgSurface: string) {
  const solid = solveContrastLightness(
    mode === 'light' ? 0.54 : 0.68,
    chroma,
    hue,
    bgSurface,
    3.0,
    mode === 'light' ? 'darker' : 'lighter',
  );
  const subtleBg = formatOklch(mode === 'light' ? 0.94 : 0.24, chroma * 0.28, hue);
  const border = formatOklch(mode === 'light' ? 0.76 : 0.45, chroma * 0.55, hue);
  const text = solveContrastLightness(
    mode === 'light' ? 0.42 : 0.78,
    chroma * 0.88,
    hue,
    subtleBg,
    4.5,
    mode === 'light' ? 'darker' : 'lighter',
  );
  return { solid, subtleBg, border, text };
}

export function generateModeTokens(preset: ThemePreset, mode: ResolvedMode): SemanticTokens {
  const { accent, neutral, status, surfaceStyle } = preset.seeds;
  const nHue = normalizeHue(neutral.hue);
  const nChroma = Math.max(0, Math.min(0.06, neutral.chroma));
  const aHue = normalizeHue(accent.hue);
  const aChroma = Math.max(0.02, Math.min(0.28, accent.chroma));

  const stops = getNeutralStops(mode, neutral.contrast);
  const borders = getBorderLightness(mode, surfaceStyle.borderEmphasis);

  const bgCanvas = formatOklch(stops.canvasL, nChroma * 0.85, nHue);
  const bgSurface = formatOklch(stops.surfaceL, nChroma * 0.65, nHue);
  const bgSurfaceHover = formatOklch(stops.hoverL, nChroma * 0.85, nHue);
  const bgSurfaceActive = formatOklch(stops.activeL, nChroma * 0.95, nHue);
  const bgElevated = formatOklch(stops.elevatedL, nChroma * 0.6, nHue);
  const bgSubtle = formatOklch(stops.subtleL, nChroma * 0.9, nHue);
  const bgOverlay =
    mode === 'light' ? 'oklch(0.18 0.015 250 / 0.45)' : 'oklch(0.08 0.015 250 / 0.68)';

  const textPrimary = solveContrastLightness(
    stops.textPrimaryL,
    nChroma * 0.5,
    nHue,
    bgSurface,
    stops.minPrimaryContrast,
    mode === 'light' ? 'darker' : 'lighter',
  );
  const textSecondary = solveContrastLightness(
    stops.textSecondaryL,
    nChroma * 0.75,
    nHue,
    bgSurface,
    stops.minSecondaryContrast,
    mode === 'light' ? 'darker' : 'lighter',
  );
  const textMuted = solveContrastLightness(
    stops.textMutedL,
    nChroma * 0.65,
    nHue,
    bgSurface,
    stops.minMutedContrast,
    mode === 'light' ? 'darker' : 'lighter',
  );

  const accentPair = solveAccentPair(aHue, aChroma, bgSurface, mode);
  const textLink = solveContrastLightness(
    mode === 'light' ? 0.47 : 0.74,
    Math.min(aChroma, 0.22),
    aHue,
    bgSurface,
    4.6,
    mode === 'light' ? 'darker' : 'lighter',
  );

  const accentSubtle = formatOklch(mode === 'light' ? 0.935 : 0.25, aChroma * 0.28, aHue);
  const accentBorder = formatOklch(mode === 'light' ? 0.76 : 0.48, aChroma * 0.6, aHue);
  const focusRing = solveContrastLightness(
    mode === 'light' ? 0.52 : 0.72,
    aChroma,
    aHue,
    bgCanvas,
    3.2,
    mode === 'light' ? 'darker' : 'lighter',
  );

  const borderSubtle = formatOklch(borders.subtleL, nChroma * 0.85, nHue);
  const borderDefault = formatOklch(borders.defaultL, nChroma * 0.9, nHue);
  const borderStrong = formatOklch(borders.strongL, nChroma, nHue);

  const scrollbarTrack = bgCanvas;
  const scrollbarThumb = solveContrastLightness(
    mode === 'light' ? 0.62 : 0.48,
    nChroma * 0.8,
    nHue,
    scrollbarTrack,
    3.2,
    mode === 'light' ? 'darker' : 'lighter',
  );

  const success = generateStatusSet(status?.successHue ?? 150, 0.16, mode, bgSurface);
  const warning = generateStatusSet(status?.warningHue ?? 78, 0.15, mode, bgSurface);
  const danger = generateStatusSet(status?.dangerHue ?? 25, 0.19, mode, bgSurface);
  const info = generateStatusSet(status?.infoHue ?? 242, 0.15, mode, bgSurface);

  const baseTokens: SemanticTokens = {
    '--bg-canvas': bgCanvas,
    '--bg-surface': bgSurface,
    '--bg-surface-hover': bgSurfaceHover,
    '--bg-surface-active': bgSurfaceActive,
    '--bg-elevated': bgElevated,
    '--bg-subtle': bgSubtle,
    '--bg-overlay': bgOverlay,
    '--text-primary': textPrimary,
    '--text-secondary': textSecondary,
    '--text-muted': textMuted,
    '--text-on-accent': accentPair.textOnAccent,
    '--text-link': textLink,
    '--border-subtle': borderSubtle,
    '--border-default': borderDefault,
    '--border-strong': borderStrong,
    '--focus-ring': focusRing,
    '--accent-default': accentPair.accentDefault,
    '--accent-hover': accentPair.accentHover,
    '--accent-active': accentPair.accentActive,
    '--accent-subtle': accentSubtle,
    '--accent-border': accentBorder,
    '--scrollbar-track': scrollbarTrack,
    '--scrollbar-thumb': scrollbarThumb,
    '--status-success': success.solid,
    '--status-success-bg': success.subtleBg,
    '--status-success-border': success.border,
    '--status-success-text': success.text,
    '--status-warning': warning.solid,
    '--status-warning-bg': warning.subtleBg,
    '--status-warning-border': warning.border,
    '--status-warning-text': warning.text,
    '--status-danger': danger.solid,
    '--status-danger-bg': danger.subtleBg,
    '--status-danger-border': danger.border,
    '--status-danger-text': danger.text,
    '--status-info': info.solid,
    '--status-info-bg': info.subtleBg,
    '--status-info-border': info.border,
    '--status-info-text': info.text,
    ...getRadiusTokens(surfaceStyle.radius),
    ...getShadowTokens(surfaceStyle.shadow, mode),
  };

  const modeOverrides = preset.overrides?.[mode];
  if (!modeOverrides) {
    return baseTokens;
  }

  return {
    ...baseTokens,
    ...modeOverrides,
  };
}

export function generatePresetTokens(preset: ThemePreset): {
  light: SemanticTokens;
  dark: SemanticTokens;
} {
  return {
    light: generateModeTokens(preset, 'light'),
    dark: generateModeTokens(preset, 'dark'),
  };
}

export function auditPresetContrast(tokens: SemanticTokens): ContrastAuditItem[] {
  const checks: Array<{
    id: string;
    label: string;
    fg: keyof SemanticTokens;
    bg: keyof SemanticTokens;
    target: number;
  }> = [
    {
      id: 'primary-surface',
      label: 'Primary text on surface',
      fg: '--text-primary',
      bg: '--bg-surface',
      target: 4.5,
    },
    {
      id: 'secondary-surface',
      label: 'Secondary text on surface',
      fg: '--text-secondary',
      bg: '--bg-surface',
      target: 4.5,
    },
    {
      id: 'on-accent',
      label: 'Button text on accent',
      fg: '--text-on-accent',
      bg: '--accent-default',
      target: 4.5,
    },
    {
      id: 'link-surface',
      label: 'Link text on surface',
      fg: '--text-link',
      bg: '--bg-surface',
      target: 4.5,
    },
    {
      id: 'accent-surface',
      label: 'Accent control on surface',
      fg: '--accent-default',
      bg: '--bg-surface',
      target: 3.0,
    },
    {
      id: 'scrollbar-contrast',
      label: 'Scrollbar thumb on track',
      fg: '--scrollbar-thumb',
      bg: '--scrollbar-track',
      target: 3.0,
    },
    {
      id: 'danger-text',
      label: 'Danger text on alert fill',
      fg: '--status-danger-text',
      bg: '--status-danger-bg',
      target: 4.5,
    },
  ];

  return checks.map((c) => {
    const ratio = contrastRatio(tokens[c.fg], tokens[c.bg]);
    const rounded = Math.round(ratio * 100) / 100;
    const pass = ratio >= c.target;
    let grade: ContrastAuditItem['grade'] = 'Fail';
    if (ratio >= 7) grade = 'AAA';
    else if (ratio >= 4.5) grade = 'AA';
    else if (ratio >= 3) grade = 'AA Large / UI';

    return {
      id: c.id,
      label: c.label,
      foregroundToken: c.fg,
      backgroundToken: c.bg,
      ratio: rounded,
      target: c.target,
      pass,
      grade,
    };
  });
}
