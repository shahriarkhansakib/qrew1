'use client';

import { MailCheck } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { PasswordInput } from '@/components/password-input';
import { AuthShell } from '@/components/ui/auth-shell';
import { AlertBanner } from '@/components/ui/toast-banner';
import { authClient } from '@/lib/auth-client';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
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
        setErrorMessage(result.error.message ?? 'Unable to create account');
        return;
      }

      setRegisteredEmail(email.trim().toLowerCase());
    } catch {
      setErrorMessage('Network error while creating your account');
    } finally {
      setSubmitting(false);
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
        <div data-testid="register-success" className="space-y-4">
          <div className="rounded-lg border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-4 text-sm text-[var(--qrew-text)]">
            <div className="flex items-start gap-3">
              <MailCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-success)]"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-semibold">
                  Check your email to verify your account before signing in.
                </p>
                <p className="text-xs text-[var(--qrew-muted)]">
                  Verification sent to <strong>{registeredEmail}</strong>.
                </p>
              </div>
            </div>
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

      <p className="mt-5 text-center text-sm text-[var(--qrew-muted)]">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-[var(--panel-accent)] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
