'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useState } from 'react';
import { AuthShell } from '@/components/ui/auth-shell';
import { AlertBanner } from '@/components/ui/toast-banner';
import { authClient } from '@/lib/auth-client';
import { formatAuthErrorMessage } from '@/lib/auth-helpers';

const VERIFY_SHELL_PROPS = {
  title: 'Resend verification email',
  subtitle: 'Enter your email address to receive a fresh account verification link.',
  asideBadge: 'Universal Account · Verification',
  asideHeadline: 'Verify Your Work Email',
  asideCopy:
    'Confirming your email unlocks workspace creation, tenant invitations, and security settings.',
  domainBadge: 'url: qrew.com/verify-email',
} as const;

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get('email') ?? '';
  const urlError = searchParams.get('error');

  const [email, setEmail] = useState(initialEmail);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    urlError
      ? 'Your previous verification link is invalid or expired. Request a fresh link below.'
      : null,
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setSent(false);

    try {
      const result = await authClient.sendVerificationEmail({
        email: email.trim(),
        callbackURL: '/dashboard',
      });

      if (result.error) {
        setErrorMessage(formatAuthErrorMessage(result.error, 'Unable to send verification email'));
        return;
      }

      setSent(true);
    } catch {
      setErrorMessage('Network error while sending verification email');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell {...VERIFY_SHELL_PROPS}>
      <div className="space-y-5">
        {errorMessage ? (
          <AlertBanner
            tone="error"
            message={errorMessage}
            onDismiss={() => setErrorMessage(null)}
          />
        ) : null}

        {sent ? (
          <AlertBanner
            tone="success"
            testId="verify-email-resend-success"
            message={
              <>
                If an unverified account exists for <strong>{email.trim().toLowerCase()}</strong>, a
                new verification link has been sent to your inbox.
              </>
            }
          />
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="verify-email-input" className="qrew-label">
              Work email
            </label>
            <input
              id="verify-email-input"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="asif@company.com"
              className="qrew-input"
            />
          </div>

          <button type="submit" className="qrew-btn-primary w-full" disabled={submitting}>
            {submitting ? 'Sending verification email...' : 'Send verification email'}
          </button>
        </form>

        <div className="border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-muted)]">
          Already verified?{' '}
          <Link href="/login" className="font-semibold text-[var(--text-link)] hover:underline">
            Back to sign in
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <AuthShell {...VERIFY_SHELL_PROPS}>
          <p className="text-sm text-[var(--text-muted)]">Loading...</p>
        </AuthShell>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
