'use client';

import type { AcceptInvitationResponseDto, AuthenticatedUserDto } from '@qrew/contracts';
import { ArrowRight, CheckCircle2, MailPlus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { AuthShell } from '@/components/ui/auth-shell';
import { StatusBadge } from '@/components/ui/status-badge';
import { AlertBanner } from '@/components/ui/toast-banner';
import { readApiErrorMessage } from '@/lib/ui-utils';

interface AcceptInvitationClientProps {
  readonly token: string;
  readonly currentUser: AuthenticatedUserDto | null;
}

export function AcceptInvitationClient({ token, currentUser }: AcceptInvitationClientProps) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [accepted, setAccepted] = useState<AcceptInvitationResponseDto | null>(null);

  async function handleAccept() {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/v1/invitations/accept', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ token }),
      });
      if (!res.ok) {
        setErrorMessage(await readApiErrorMessage(res, 'Unable to accept invitation'));
        return;
      }
      const data = (await res.json()) as AcceptInvitationResponseDto;
      setAccepted(data);
    } catch {
      setErrorMessage('Network error while accepting invitation');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Tenant Invitation"
      subtitle="Join an authorized organization and receive your assigned role permissions."
      asideBadge="Team Onboarding"
      asideHeadline="Verified access across offices and teams."
      asideCopy="Invitations are bound to your verified business email address and take effect immediately across your workspace."
    >
      {!token ? (
        <AlertBanner
          tone="error"
          message="Missing invitation token in link. Please use the full link from your invitation email."
        />
      ) : !currentUser ? (
        <div className="space-y-4">
          <div className="qrew-nested-surface p-4 text-sm text-[var(--text-muted)]">
            Sign in or create a Qrew account with the invited email address to accept this
            invitation.
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/login" className="qrew-btn-primary flex-1">
              Sign in
            </Link>
            <Link href="/register" className="qrew-btn-secondary flex-1">
              Create account
            </Link>
          </div>
        </div>
      ) : accepted ? (
        <div data-testid="invitation-accepted-banner" className="space-y-4">
          <div className="rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-4 text-sm text-[var(--text-primary)]">
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-success)]"
                aria-hidden="true"
              />
              <div>
                You have joined <strong>{accepted.tenantName}</strong> as{' '}
                <StatusBadge value={accepted.roleKey} />.
              </div>
            </div>
          </div>
          <Link href={accepted.defaultRedirectPath} className="qrew-btn-primary w-full">
            <span>Open Workspace Dashboard</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="qrew-nested-surface flex items-center justify-between px-4 py-3 text-sm">
            <span className="text-[var(--text-muted)]">Signed in as</span>
            <strong className="text-[var(--text-primary)]">{currentUser.email}</strong>
          </div>

          {errorMessage ? (
            <AlertBanner
              tone="error"
              testId="invitation-accept-error"
              message={errorMessage}
              onDismiss={() => setErrorMessage(null)}
            />
          ) : null}

          <button
            type="button"
            className="qrew-btn-primary w-full"
            data-testid="accept-invitation-btn"
            disabled={submitting}
            onClick={handleAccept}
          >
            <MailPlus className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Accepting invitation...' : 'Accept invitation'}</span>
          </button>
        </div>
      )}
    </AuthShell>
  );
}
