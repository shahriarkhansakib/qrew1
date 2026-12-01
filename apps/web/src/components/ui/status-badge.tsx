interface StatusBadgeProps {
  readonly value: string;
  readonly testId?: string;
  readonly className?: string;
}

type BadgeStyle =
  | { kind: 'status'; container: string; dot: string }
  | { kind: 'role'; container: string };

const STATUS_BADGES: Record<string, BadgeStyle> = {
  active: {
    kind: 'status',
    container:
      'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-success)]',
    dot: 'bg-[var(--color-success)]',
  },
  ok: {
    kind: 'status',
    container:
      'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-success)]',
    dot: 'bg-[var(--color-success)]',
  },
  connected: {
    kind: 'status',
    container:
      'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-success)]',
    dot: 'bg-[var(--color-success)]',
  },
  enabled: {
    kind: 'status',
    container:
      'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-success)]',
    dot: 'bg-[var(--color-success)]',
  },
  accepted: {
    kind: 'status',
    container:
      'border-[var(--color-success-border)] bg-[var(--color-success-bg)] text-[var(--color-success)]',
    dot: 'bg-[var(--color-success)]',
  },
  pending: {
    kind: 'status',
    container:
      'border-[rgba(249,115,22,0.28)] bg-[rgba(249,115,22,0.1)] text-[#ea580c] dark:border-[rgba(249,115,22,0.4)] dark:bg-[rgba(249,115,22,0.2)] dark:text-[#fb923c]',
    dot: 'bg-[#f97316] dark:bg-[#fb923c]',
  },
  degraded: {
    kind: 'status',
    container:
      'border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-[var(--color-warning)]',
    dot: 'bg-[var(--color-warning)]',
  },
  suspended: {
    kind: 'status',
    container:
      'border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] text-[var(--color-danger)]',
    dot: 'bg-[var(--color-danger)]',
  },
  revoked: {
    kind: 'status',
    container:
      'border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] text-[var(--color-danger)]',
    dot: 'bg-[var(--color-danger)]',
  },
  disconnected: {
    kind: 'status',
    container:
      'border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] text-[var(--color-danger)]',
    dot: 'bg-[var(--color-danger)]',
  },
  disabled: {
    kind: 'status',
    container:
      'border-[var(--qrew-border)] bg-[var(--qrew-surface-muted)] text-[var(--qrew-muted)]',
    dot: 'bg-[var(--qrew-muted)]',
  },
  super_admin: {
    kind: 'role',
    container:
      'border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8] dark:border-[rgba(37,99,235,0.4)] dark:bg-[rgba(37,99,235,0.2)] dark:text-[#93c5fd]',
  },
  platform_admin: {
    kind: 'role',
    container:
      'border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8] dark:border-[rgba(37,99,235,0.4)] dark:bg-[rgba(37,99,235,0.2)] dark:text-[#93c5fd]',
  },
  platform: {
    kind: 'role',
    container:
      'border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8] dark:border-[rgba(37,99,235,0.4)] dark:bg-[rgba(37,99,235,0.2)] dark:text-[#93c5fd]',
  },
  tenant_owner: {
    kind: 'role',
    container:
      'border-[#ddd6fe] bg-[#f5f3ff] text-[#6d28d9] dark:border-[rgba(124,58,237,0.4)] dark:bg-[rgba(124,58,237,0.2)] dark:text-[#c4b5fd]',
  },
  tenant_admin: {
    kind: 'role',
    container:
      'border-[#ddd6fe] bg-[#f5f3ff] text-[#6d28d9] dark:border-[rgba(124,58,237,0.4)] dark:bg-[rgba(124,58,237,0.2)] dark:text-[#c4b5fd]',
  },
  tenant: {
    kind: 'role',
    container:
      'border-[#ddd6fe] bg-[#f5f3ff] text-[#6d28d9] dark:border-[rgba(124,58,237,0.4)] dark:bg-[rgba(124,58,237,0.2)] dark:text-[#c4b5fd]',
  },
  office_manager: {
    kind: 'role',
    container:
      'border-[#99f6e4] bg-[#f0fdfa] text-[#0f766e] dark:border-[rgba(13,148,136,0.4)] dark:bg-[rgba(13,148,136,0.2)] dark:text-[#5eead4]',
  },
  office_member: {
    kind: 'role',
    container:
      'border-[#99f6e4] bg-[#f0fdfa] text-[#0f766e] dark:border-[rgba(13,148,136,0.4)] dark:bg-[rgba(13,148,136,0.2)] dark:text-[#5eead4]',
  },
  office: {
    kind: 'role',
    container:
      'border-[#99f6e4] bg-[#f0fdfa] text-[#0f766e] dark:border-[rgba(13,148,136,0.4)] dark:bg-[rgba(13,148,136,0.2)] dark:text-[#5eead4]',
  },
  shared: {
    kind: 'role',
    container:
      'border-[var(--color-info-border)] bg-[var(--color-info-bg)] text-[var(--color-info)]',
  },
  authn: {
    kind: 'role',
    container: 'border-[var(--qrew-border)] bg-[var(--qrew-surface-muted)] text-[var(--qrew-text)]',
  },
};

export function StatusBadge({ value, testId, className }: StatusBadgeProps) {
  const style = STATUS_BADGES[value.toLowerCase()];

  if (style?.kind === 'status') {
    return (
      <span
        data-testid={testId}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11.5px] leading-none font-medium ${style.container}${className ? ` ${className}` : ''}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
        <span>{value}</span>
      </span>
    );
  }

  const roleContainer =
    style?.container ??
    'border-[var(--qrew-border)] bg-[var(--qrew-surface-muted)] text-[var(--qrew-text)]';

  return (
    <span
      data-testid={testId}
      className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold tracking-tight ${roleContainer}${className ? ` ${className}` : ''}`}
    >
      {value}
    </span>
  );
}
