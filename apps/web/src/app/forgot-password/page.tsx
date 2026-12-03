'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { AuthShell } from '@/components/ui/auth-shell';
import { AlertBanner } from '@/components/ui/toast-banner';
import { authClient } from '@/lib/auth-client';
import { formatAuthErrorMessage } from '@/lib/auth-helpers';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: '/reset-password',
      });

      if (result.error) {
        setErrorMessage(
          formatAuthErrorMessage(result.error, 'Unable to send password reset email'),
        );
        return;
      }

      setSubmitted(true);
    } catch {
      setErrorMessage('Network error while requesting password reset');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email address and we will send you a link to set a new password."
      asideBadge="Universal Account · Recovery"
      asideHeadline="Recover Your Qrew Account"
      asideCopy="We will send a single-use password reset link to your verified work email address."
      domainBadge="url: qrew.com/forgot-password"
    >
      <div className="space-y-5">
        {errorMessage ? (
          <AlertBanner
            tone="error"
            message={errorMessage}
            onDismiss={() => setErrorMessage(null)}
          />
        ) : null}

        {submitted ? (
          <AlertBanner
            tone="success"
            testId="forgot-password-success"
            message={
              <>
                If an account exists for <strong>{email.trim().toLowerCase()}</strong>, we sent a
                password reset link. Check your inbox and spam folder.
              </>
            }
          />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="forgot-email" className="qrew-label">
                Work email
              </label>
              <input
                id="forgot-email"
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
              {submitting ? 'Sending reset link...' : 'Send reset link'}
            </button>
          </form>
        )}

        <div className="border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-muted)]">
          Remembered your password?{' '}
          <Link href="/login" className="font-semibold text-[var(--text-link)] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
