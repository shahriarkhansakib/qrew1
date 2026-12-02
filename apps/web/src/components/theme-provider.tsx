'use client';

import { Moon, Sun } from 'lucide-react';
import { useEffect, useSyncExternalStore } from 'react';

export type QrewTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'qrew-theme';
const THEME_EVENT = 'qrew:theme-change';

function subscribeTheme(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) {
      onStoreChange();
    }
  };
  const handleCustom = () => onStoreChange();

  window.addEventListener('storage', handleStorage);
  window.addEventListener(THEME_EVENT, handleCustom);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(THEME_EVENT, handleCustom);
  };
}

function getClientThemeSnapshot(): QrewTheme {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch {
    // Ignore storage read errors in restricted contexts.
  }
  return 'light';
}

function getServerThemeSnapshot(): QrewTheme {
  return 'light';
}

export function useQrewTheme(): readonly [QrewTheme, () => void] {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getClientThemeSnapshot,
    getServerThemeSnapshot,
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  function toggleTheme() {
    const next: QrewTheme = theme === 'dark' ? 'light' : 'dark';
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors in restricted contexts.
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return [theme, toggleTheme] as const;
}

export function ThemeSyncEffect() {
  useQrewTheme();
  return null;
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
      ? 'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--qrew-border)] bg-[var(--qrew-surface-muted)] text-[var(--qrew-text)] transition-all hover:-translate-y-px hover:border-[var(--panel-accent)] hover:bg-[var(--qrew-surface-hover)] hover:text-[var(--panel-accent)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--panel-accent)]'
      : 'inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-dashed border-[var(--qrew-border)] bg-[var(--qrew-surface-muted)] text-[var(--qrew-text)] transition-all hover:-translate-y-px hover:border-[var(--panel-accent)] hover:bg-[var(--qrew-surface-hover)] hover:text-[var(--panel-accent)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--panel-accent)]';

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
        <Sun className="h-[15px] w-[15px] text-amber-400" aria-hidden="true" />
      ) : (
        <Moon className="h-[15px] w-[15px] text-[var(--qrew-text)]" aria-hidden="true" />
      )}
    </button>
  );
}
