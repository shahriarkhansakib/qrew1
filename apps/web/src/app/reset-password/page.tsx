'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useState } from 'react';
import { PasswordInput } from '@/components/password-input';
import { AuthShell } from '@/components/ui/auth-shell';
import { AlertBanner } from '@/components/ui/toast-banner';
import { authClient } from '@/lib/auth-client';
import { formatAuthErrorMessage } from '@/lib/auth-helpers';

const RESET_SHELL_PROPS = {
  title: 'Choose a new password',
  subtitle:
    'Set a new password for your Qrew account. All previous active sessions will be signed out.',
  asideBadge: 'Universal Account · Password Reset',
  asideHeadline: 'Update Your Account Password',
  asideCopy:
    'Resetting your password immediately revokes earlier active sessions across your workspaces.',
  domainBadge: 'url: qrew.com/reset-password',
} as const;

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const urlError = searchParams.get('error');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState(false);

  const hasInvalidTokenState = Boolean(urlError) || !token;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (newPassword.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await authClient.resetPassword({
        newPassword,
        token,
      });

      if (result.error) {
        setErrorMessage(
          formatAuthErrorMessage(
            result.error,
            'This reset link is invalid or has expired. Please request a new one.',
          ),
        );
        return;
      }

      setResetSuccess(true);
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      setErrorMessage('Network error while resetting password');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell {...RESET_SHELL_PROPS}>
      <div className="space-y-5">
        {resetSuccess ? (
          <div className="space-y-4">
            <AlertBanner
              tone="success"
              testId="reset-password-success"
              message="Your password has been updated and all previous login sessions have been signed out."
            />
            <Link href="/login" className="qrew-btn-primary w-full">
              Sign in with your new password
            </Link>
          </div>
        ) : hasInvalidTokenState ? (
          <div className="space-y-4">
            <AlertBanner
              tone="error"
              testId="reset-password-invalid"
              message="This password reset link is invalid or has expired. Please request a new one."
            />
            <Link href="/forgot-password" className="qrew-btn-primary w-full">
              Request new reset link
            </Link>
          </div>
        ) : (
          <>
            {errorMessage ? (
              <AlertBanner
                tone="error"
                message={errorMessage}
                onDismiss={() => setErrorMessage(null)}
              />
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="reset-new-password" className="qrew-label">
                  New password
                </label>
                <PasswordInput
                  id="reset-new-password"
                  name="newPassword"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={setNewPassword}
                  placeholder="At least 8 characters"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reset-confirm-password" className="qrew-label">
                  Confirm new password
                </label>
                <PasswordInput
                  id="reset-confirm-password"
                  name="confirmPassword"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  placeholder="Re-enter your new password"
                />
              </div>

              <button type="submit" className="qrew-btn-primary w-full" disabled={submitting}>
                {submitting ? 'Updating password...' : 'Update password'}
              </button>
            </form>

            <div className="border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-muted)]">
              Link expired?{' '}
              <Link
                href="/forgot-password"
                className="font-semibold text-[var(--text-link)] hover:underline"
              >
                Request another reset email
              </Link>
              {' · '}
              <Link href="/login" className="font-semibold text-[var(--text-link)] hover:underline">
                Back to sign in
              </Link>
            </div>
          </>
        )}
      </div>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthShell {...RESET_SHELL_PROPS}>
          <p className="text-sm text-[var(--text-muted)]">Loading...</p>
        </AuthShell>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
