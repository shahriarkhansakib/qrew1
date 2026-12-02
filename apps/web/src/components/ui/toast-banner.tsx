'use client';

import { AlertCircle, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import type { ReactNode } from 'react';

interface AlertBannerProps {
  readonly tone: 'error' | 'success' | 'warning';
  readonly message: ReactNode;
  readonly testId?: string;
  readonly onDismiss?: () => void;
}

const TONE_STYLES = {
  error: {
    container:
      'border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] text-[var(--color-danger)]',
    icon: <AlertCircle className="h-[18px] w-[18px] shrink-0 text-[var(--color-danger)]" />,
    role: 'alert' as const,
  },
  success: {
    container:
      'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-success)]',
    icon: <CheckCircle2 className="h-[18px] w-[18px] shrink-0 text-[var(--color-success)]" />,
    role: undefined,
  },
  warning: {
    container:
      'border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-[var(--color-warning)]',
    icon: <AlertTriangle className="h-[18px] w-[18px] shrink-0 text-[var(--color-warning)]" />,
    role: undefined,
  },
};

export function AlertBanner({ tone, message, testId, onDismiss }: AlertBannerProps) {
  const styles = TONE_STYLES[tone];

  return (
    <div
      role={styles.role}
      data-testid={testId}
      className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-[13px] shadow-xs ${styles.container}`}
    >
      <div className="flex items-start gap-2.5">
        {styles.icon}
        <div className="leading-relaxed text-[var(--qrew-text)]">{message}</div>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded-md p-1 opacity-75 transition-opacity hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
