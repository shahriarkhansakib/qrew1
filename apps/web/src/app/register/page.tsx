'use client';

import { MailCheck } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { PasswordInput } from '@/components/password-input';
import { AuthShell } from '@/components/ui/auth-shell';
import { AlertBanner } from '@/components/ui/toast-banner';
import { authClient } from '@/lib/auth-client';
import { formatAuthErrorMessage } from '@/lib/auth-helpers';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        callbackURL: '/dashboard',
      });

      if (result.error) {
        setErrorMessage(formatAuthErrorMessage(result.error, 'Unable to create account'));
        return;
      }

      setRegisteredEmail(email.trim().toLowerCase());
      setResendSuccess(false);
    } catch {
      setErrorMessage('Network error while creating your account');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendVerification() {
    if (!registeredEmail) return;
    setResending(true);
    setErrorMessage(null);
    setResendSuccess(false);

    try {
      const result = await authClient.sendVerificationEmail({
        email: registeredEmail,
        callbackURL: '/dashboard',
      });

      if (result.error) {
        setErrorMessage(
          formatAuthErrorMessage(result.error, 'Unable to resend verification email'),
        );
        return;
      }

      setResendSuccess(true);
    } catch {
      setErrorMessage('Network error while resending verification email');
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthShell
      title="Create your Qrew account"
      subtitle="Provision your verified business identity to launch or join an organization."
      asideBadge="Organization Onboarding"
      asideHeadline="Onboard teams and offices in minutes."
      asideCopy="Verify your work email once, create multi-office organizations, invite team members by role, and track authorization state cleanly."
    >
      {errorMessage ? (
        <div className="mb-4">
          <AlertBanner
            tone="error"
            message={errorMessage}
            onDismiss={() => setErrorMessage(null)}
          />
        </div>
      ) : null}

      {registeredEmail ? (
        <div className="space-y-4">
          <div
            data-testid="register-success"
            className="rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-4 text-sm text-[var(--text-primary)]"
          >
            <div className="flex items-start gap-3">
              <MailCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-success)]"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-semibold">
                  Check your email to verify your account before signing in.
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Verification sent to <strong>{registeredEmail}</strong>.
                </p>
              </div>
            </div>
          </div>

          {resendSuccess ? (
            <AlertBanner
              tone="success"
              testId="resend-verification-success"
              message={`A fresh verification link has been sent to ${registeredEmail}.`}
            />
          ) : null}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="qrew-btn-secondary"
              data-testid="resend-verification-btn"
              disabled={resending}
              onClick={handleResendVerification}
            >
              {resending ? 'Sending...' : 'Resend verification email'}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="register-name" className="qrew-label">
              Full name
            </label>
            <input
              id="register-name"
              name="name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Asif Rahman"
              className="qrew-input"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="register-email" className="qrew-label">
              Work email
            </label>
            <input
              id="register-email"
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

          <div className="space-y-1.5">
            <label htmlFor="register-password" className="qrew-label">
              Password
            </label>
            <PasswordInput
              id="register-password"
              name="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={setPassword}
              placeholder="At least 8 characters"
            />
          </div>

          <button type="submit" className="qrew-btn-primary w-full" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-sm text-[var(--text-muted)]">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-[var(--text-link)] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
