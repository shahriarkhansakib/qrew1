'use client';

import { Moon, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import { QREW_THEME_CONFIG } from '@/lib/theme-config';
import { NextThemeProvider, useTheme } from '@/theme/next';

export type QrewTheme = 'light' | 'dark';

export function QrewThemeProvider({ children }: { readonly children: ReactNode }) {
  return <NextThemeProvider config={QREW_THEME_CONFIG}>{children}</NextThemeProvider>;
}

export function useQrewTheme(): readonly [QrewTheme, () => void] {
  const { resolvedMode, setGlobalMode } = useTheme();
  const toggleMode = () => setGlobalMode(resolvedMode === 'dark' ? 'light' : 'dark');
  return [resolvedMode, toggleMode] as const;
}

interface ThemeToggleButtonProps {
  readonly variant?: 'topbar' | 'landing';
  readonly className?: string;
}

export function ThemeToggleButton({ variant = 'topbar', className }: ThemeToggleButtonProps) {
  const [theme, toggleTheme] = useQrewTheme();
  const isDark = theme === 'dark';

  const variantClasses =
    variant === 'landing'
      ? 'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-primary)] transition-all hover:-translate-y-px hover:border-[var(--text-link)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-link)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]'
      : 'inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-dashed border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-primary)] transition-all hover:-translate-y-px hover:border-[var(--text-link)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-link)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      data-testid="theme-toggle-btn"
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={className ?? variantClasses}
    >
      {isDark ? (
        <Sun className="h-[15px] w-[15px] text-[var(--status-warning)]" aria-hidden="true" />
      ) : (
        <Moon className="h-[15px] w-[15px] text-[var(--text-primary)]" aria-hidden="true" />
      )}
    </button>
  );
}
