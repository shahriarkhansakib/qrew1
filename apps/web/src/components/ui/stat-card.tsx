import type { ReactNode } from 'react';

interface StatCardProps {
  readonly label: string;
  readonly value: ReactNode;
  readonly caption?: ReactNode;
  readonly icon: ReactNode;
  readonly testId?: string;
  readonly accent?: 'indigo' | 'emerald' | 'amber' | 'sky' | 'rose' | 'panel';
}

const ACCENT_STYLES: Record<NonNullable<StatCardProps['accent']>, string> = {
  panel: 'bg-[var(--accent-subtle)] text-[var(--text-link)]',
  indigo: 'bg-[#f5f3ff] text-[#7c3aed] dark:bg-[rgba(167,139,250,0.18)] dark:text-[#a78bfa]',
  emerald: 'bg-[var(--status-success-bg)] text-[var(--status-success)]',
  amber: 'bg-[var(--status-warning-bg)] text-[var(--status-warning)]',
  sky: 'bg-[var(--status-info-bg)] text-[var(--status-info)]',
  rose: 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]',
};

export function StatCard({ label, value, caption, icon, testId, accent = 'panel' }: StatCardProps) {
  return (
    <div className="qrew-card-surface flex flex-col gap-3 p-[18px_20px] transition-shadow hover:shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium tracking-[0.5px] text-[var(--text-muted)] uppercase">
          {label}
        </span>
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${ACCENT_STYLES[accent]}`}
        >
          {icon}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <strong
          data-testid={testId}
          className="block truncate text-[24px] leading-tight font-bold tracking-[-0.5px] text-[var(--text-primary)]"
        >
          {value}
        </strong>
        {caption ? (
          <div className="truncate text-[11.5px] text-[var(--text-muted)]">{caption}</div>
        ) : null}
      </div>
    </div>
  );
}
