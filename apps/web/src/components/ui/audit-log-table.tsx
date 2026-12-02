'use client';

import type { AuditLogDto } from '@qrew/contracts';
import { Activity, Search } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from './status-badge';

interface AuditLogTableProps {
  readonly title: string;
  readonly description?: string;
  readonly logs: readonly AuditLogDto[];
  readonly scopeOptions: readonly ('tenant' | 'office' | 'platform' | 'authn')[];
  readonly sectionTestId?: string;
  readonly tableTestId: string;
  readonly scopeSelectLabel: string;
  readonly searchLabel: string;
  readonly restrictedMessage?: string | null;
}

function getActionBadgeStyle(action: string): string {
  const lower = action.toLowerCase();
  if (lower.includes('create') || lower.includes('accept') || lower.includes('activate')) {
    return 'bg-[var(--color-success-bg)] text-[var(--color-success)] border-[var(--color-success-border)]';
  }
  if (lower.includes('delete') || lower.includes('revoke') || lower.includes('remove')) {
    return 'bg-[var(--color-danger-bg)] text-[var(--color-danger)] border-[var(--color-danger-border)]';
  }
  if (lower.includes('status') || lower.includes('suspend')) {
    return 'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-[var(--color-warning-border)]';
  }
  return 'bg-[var(--color-info-bg)] text-[var(--color-info)] border-[var(--color-info-border)]';
}

export function AuditLogTable({
  title,
  description,
  logs,
  scopeOptions,
  sectionTestId,
  tableTestId,
  scopeSelectLabel,
  searchLabel,
  restrictedMessage,
}: AuditLogTableProps) {
  const [scopeFilter, setScopeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLogs = logs.filter((entry) => {
    if (scopeFilter !== 'all' && entry.scopeType !== scopeFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.action.toLowerCase().includes(q) ||
      entry.targetType.toLowerCase().includes(q) ||
      (entry.actorEmail ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <section className="qrew-card-surface overflow-hidden" data-testid={sectionTestId}>
      <div className="flex flex-col gap-3 border-b border-[var(--qrew-border-subtle)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[var(--panel-accent)]" aria-hidden="true" />
            <h2 className="text-[15px] font-semibold text-[var(--qrew-text)]">
              {title} ({filteredLogs.length})
            </h2>
          </div>
          {description ? (
            <p className="mt-0.5 text-[12.5px] text-[var(--qrew-muted)]">{description}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label={scopeSelectLabel}
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value)}
            className="qrew-select w-auto min-w-[140px]"
          >
            <option value="all">All scopes</option>
            {scopeOptions.map((scope) => (
              <option key={scope} value={scope}>
                {scope.charAt(0).toUpperCase() + scope.slice(1)} scope
              </option>
            ))}
          </select>

          <div className="relative min-w-[220px] flex-1 sm:w-64 sm:flex-none">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--qrew-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label={searchLabel}
              placeholder="Filter action, target, or actor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="qrew-input pl-9"
            />
          </div>
        </div>
      </div>

      {restrictedMessage ? (
        <div className="px-5 py-8 text-center text-[13px] text-[var(--qrew-muted)]">
          {restrictedMessage}
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="px-5 py-8 text-center text-[13px] text-[var(--qrew-muted)]">
          No matching audit events.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]" data-testid={tableTestId}>
            <thead>
              <tr className="qrew-table-th">
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">Scope</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Target</th>
                <th className="px-4 py-2.5">Metadata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--qrew-border-subtle)]">
              {filteredLogs.map((entry) => (
                <tr
                  key={entry.id}
                  data-testid={`audit-row-${entry.action}`}
                  className="qrew-table-row"
                >
                  <td className="px-4 py-3 text-xs whitespace-nowrap text-[var(--qrew-muted)]">
                    {new Date(entry.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={entry.scopeType} />
                  </td>
                  <td className="px-4 py-3">
                    <code
                      className={`inline-block rounded-[4px] border px-1.5 py-0.5 font-mono text-[11px] font-semibold ${getActionBadgeStyle(entry.action)}`}
                    >
                      {entry.action}
                    </code>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--qrew-text)]">
                    {entry.actorEmail ?? entry.actorUserId ?? 'system'}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <code className="rounded-[4px] border border-[var(--qrew-border-subtle)] bg-[var(--qrew-surface-muted)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--qrew-muted)]">
                      {entry.targetType}
                    </code>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-xs break-words text-[var(--qrew-muted)]">
                    <code className="inline-block rounded-[4px] border border-[var(--qrew-border-subtle)] bg-[var(--qrew-surface-muted)] px-1.5 py-0.5 font-mono text-[11px]">
                      {JSON.stringify(entry.metadata)}
                    </code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
