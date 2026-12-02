'use client';

import type {
  AcceptInvitationResponseDto,
  InvitationPreviewDto,
  TenantPortalSummaryDto,
} from '@qrew/contracts';
import { CheckCircle2, MailCheck, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { PasswordInput } from '@/components/password-input';
import { AuthShell } from '@/components/ui/auth-shell';
import { StatusBadge } from '@/components/ui/status-badge';
import { AlertBanner } from '@/components/ui/toast-banner';
import { readApiErrorMessage } from '@/lib/ui-utils';

interface AcceptTenantInvitationClientProps {
  readonly tenant: TenantPortalSummaryDto;
  readonly token: string;
  readonly preview: InvitationPreviewDto | null;
}

export function AcceptTenantInvitationClient({
  tenant,
  token,
  preview,
}: AcceptTenantInvitationClientProps) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [accepted, setAccepted] = useState<AcceptInvitationResponseDto | null>(null);

  async function handleAccept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch(`/api/v1/t/${encodeURIComponent(tenant.slug)}/invitations/accept`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          token,
          name: name.trim(),
          password,
        }),
      });

      if (!res.ok) {
        setErrorMessage(await readApiErrorMessage(res, 'Unable to accept invitation'));
        return;
      }

      const data = (await res.json()) as AcceptInvitationResponseDto;
      setAccepted(data);
      router.push(data.defaultRedirectPath);
      router.refresh();
    } catch {
      setErrorMessage('Network error while accepting invitation');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title={`Join ${tenant.name}`}
      subtitle={`Create your tenant-local member account on /t/${tenant.slug} to accept this invitation.`}
      asideBadge={`${tenant.name} · Member Onboarding`}
      asideHeadline="Organization-Scoped Member Account"
      asideCopy="Invited members belong exclusively to the inviting organization without creating a universal Qrew platform account."
      domainBadge={`url: qrew.org/t/${tenant.slug}/invitations/accept`}
    >
      {!token || !preview ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-4 text-xs text-[var(--status-danger)]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              Invitation token is missing, invalid, or expired. Ask an administrator of{' '}
              <strong>{tenant.name}</strong> to send a new invitation.
            </div>
          </div>
          <Link href={`/t/${tenant.slug}/login`} className="qrew-btn-primary w-full">
            Go to {tenant.name} login
          </Link>
        </div>
      ) : preview.status !== 'pending' ? (
        <div className="space-y-4">
          <div className="qrew-nested-surface space-y-2 p-4 text-xs text-[var(--text-muted)]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">{preview.email}</span>
              <StatusBadge value={preview.status} />
            </div>
            <p>
              This invitation for <strong>{preview.tenantName}</strong> is currently{' '}
              <strong>{preview.status}</strong> and cannot be accepted again.
            </p>
          </div>
          <Link href={`/t/${tenant.slug}/login`} className="qrew-btn-primary w-full">
            Sign in to {tenant.name}
          </Link>
        </div>
      ) : accepted ? (
        <div className="space-y-4" data-testid="invitation-accepted">
          <div className="flex items-start gap-3 rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-4">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-success)]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[var(--status-success)]">
                Welcome to {accepted.tenantName}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Your tenant-local member account is ready with role{' '}
                <code className="font-mono font-semibold text-[var(--text-primary)]">
                  {accepted.roleKey}
                </code>
                .
              </p>
            </div>
          </div>
          <Link
            href={accepted.defaultRedirectPath}
            data-testid="continue-to-portal-link"
            className="qrew-btn-primary w-full"
          >
            Enter {accepted.tenantName} workspace
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {errorMessage ? (
            <AlertBanner
              tone="error"
              testId="accept-invite-error"
              message={errorMessage}
              onDismiss={() => setErrorMessage(null)}
            />
          ) : null}

          <div
            data-testid="invitation-preview-card"
            className="qrew-nested-surface space-y-2.5 p-4 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <MailCheck className="h-4 w-4 text-[var(--text-link)]" aria-hidden="true" />
                <span>Invitation details</span>
              </span>
              <StatusBadge value={preview.status} />
            </div>
            <div className="grid gap-1 text-[var(--text-muted)]">
              <div>
                Email: <strong className="text-[var(--text-primary)]">{preview.email}</strong>
              </div>
              <div>
                Organization:{' '}
                <strong className="text-[var(--text-primary)]">{preview.tenantName}</strong> (
                <code className="font-mono">/t/{preview.tenantSlug}</code>)
              </div>
              <div>
                Tenant role:{' '}
                <strong className="text-[var(--text-primary)]">{preview.roleName}</strong>
              </div>
              {preview.officeName ? (
                <div>
                  Initial office:{' '}
                  <strong className="text-[var(--text-primary)]">{preview.officeName}</strong>
                </div>
              ) : null}
            </div>
            <p className="border-t border-[var(--border-default)] pt-2 text-[11px] text-[var(--text-muted)]">
              This creates a tenant-local member account strictly inside {preview.tenantName}. Next
              time, sign in at <code className="font-mono">/t/{preview.tenantSlug}/login</code>.
            </p>
          </div>

          <form onSubmit={handleAccept} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="accept-invite-name" className="qrew-label">
                Full name
              </label>
              <input
                id="accept-invite-name"
                name="name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                data-testid="accept-invite-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="qrew-input"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="accept-invite-password" className="qrew-label">
                Create password
              </label>
              <PasswordInput
                id="accept-invite-password"
                name="password"
                required
                minLength={8}
                autoComplete="new-password"
                testId="accept-invite-password"
                value={password}
                onChange={setPassword}
                placeholder="At least 8 characters"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              data-testid="accept-invite-submit"
              className="qrew-btn-primary w-full"
            >
              {submitting ? 'Creating member account...' : `Create account & join ${tenant.name}`}
            </button>
          </form>
        </div>
      )}
    </AuthShell>
  );
}
