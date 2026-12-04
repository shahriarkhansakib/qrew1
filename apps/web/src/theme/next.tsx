'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import type React from 'react';
import { Suspense, useEffect, useState } from 'react';
import { ThemeProvider, useTheme } from './ThemeProvider';
import type {
  ColorModePreference,
  ThemeCapabilities,
  ThemePreset,
  ThemeStoreState,
  ThemeSystemConfig,
} from './types';

export interface NextThemeProviderProps {
  children: React.ReactNode;
  config?: ThemeSystemConfig;
  controlledState?: ThemeStoreState;
  capabilitiesOverride?: Partial<ThemeCapabilities>;
  provisionedPresetsOverride?: ThemePreset[];
  defaultPresetIdOverride?: string;
  defaultModeOverride?: ColorModePreference;
}

function SearchParamsSync({ onSearch }: { onSearch: (search: string) => void }) {
  const searchParams = useSearchParams();
  const qs = searchParams.toString();

  useEffect(() => {
    onSearch(qs ? `?${qs}` : '');
  }, [qs, onSearch]);

  return null;
}

/** Next.js App Router wrapper that keeps route & query rules synced with `usePathname()` and `useSearchParams()`. */
export function NextThemeProvider({
  children,
  config,
  controlledState,
  capabilitiesOverride,
  provisionedPresetsOverride,
  defaultPresetIdOverride,
  defaultModeOverride,
}: NextThemeProviderProps) {
  const pathname = usePathname() || '/';
  const [search, setSearch] = useState('');

  return (
    <ThemeProvider
      pathname={pathname}
      search={search}
      config={config}
      controlledState={controlledState}
      capabilitiesOverride={capabilitiesOverride}
      provisionedPresetsOverride={provisionedPresetsOverride}
      defaultPresetIdOverride={defaultPresetIdOverride}
      defaultModeOverride={defaultModeOverride}
    >
      <Suspense fallback={null}>
        <SearchParamsSync onSearch={setSearch} />
      </Suspense>
      {children}
    </ThemeProvider>
  );
}

export { useTheme };
