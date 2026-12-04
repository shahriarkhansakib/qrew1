'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

interface CopyButtonProps {
  readonly value: string;
  readonly label?: string;
  readonly ariaLabel?: string;
  readonly testId?: string;
}

export function CopyButton({ value, label, ariaLabel, testId }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in headless/restricted environments.
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      data-testid={testId}
      aria-label={ariaLabel ?? (label ? `Copy ${label}` : 'Copy to clipboard')}
      title={copied ? 'Copied' : 'Copy to clipboard'}
      className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--text-link)] hover:bg-[var(--accent-subtle)] hover:text-[var(--text-link)]"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-[var(--status-success)]" aria-hidden="true" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" aria-hidden="true" />
          {label ? <span>{label}</span> : null}
        </>
      )}
    </button>
  );
}
