'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useState } from 'react';
import { PasswordInput } from '@/components/password-input';
import { authClient } from '@/lib/auth-client';
import { formatAuthErrorMessage } from '@/lib/auth-helpers';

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
    <main className="qrew-container">
      <section className="qrew-card" style={{ maxWidth: '500px', margin: '0 auto' }}>
        <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link href="/login" className="qrew-btn qrew-btn-secondary">
            ← Back to sign in
          </Link>
        </div>

        <h1>Choose a new password</h1>

        {resetSuccess ? (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div data-testid="reset-password-success" className="qrew-alert-success">
              Your password has been updated and all previous login sessions have been signed out.
            </div>
            <Link href="/login" className="qrew-btn">
              Sign in with your new password
            </Link>
          </div>
        ) : hasInvalidTokenState ? (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div role="alert" data-testid="reset-password-invalid" className="qrew-alert-error">
              This password reset link is invalid or has expired. Please request a new one.
            </div>
            <Link href="/forgot-password" className="qrew-btn">
              Request new reset link
            </Link>
          </div>
        ) : (
          <>
            {errorMessage ? (
              <div role="alert" className="qrew-alert-error">
                {errorMessage}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="qrew-form">
              <div className="qrew-field">
                <label htmlFor="reset-new-password">New password</label>
                <PasswordInput
                  id="reset-new-password"
                  name="newPassword"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={setNewPassword}
                />
              </div>

              <div className="qrew-field">
                <label htmlFor="reset-confirm-password">Confirm new password</label>
                <PasswordInput
                  id="reset-confirm-password"
                  name="confirmPassword"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                />
              </div>

              <button type="submit" className="qrew-btn" disabled={submitting}>
                {submitting ? 'Updating password...' : 'Update password'}
              </button>
            </form>

            <p style={{ marginTop: '1rem', fontSize: '0.9rem' }}>
              Link expired? <Link href="/forgot-password">Request another reset email</Link>
            </p>
          </>
        )}
      </section>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="qrew-container">
          <section className="qrew-card" style={{ maxWidth: '500px', margin: '0 auto' }}>
            <h1>Choose a new password</h1>
            <p>Loading...</p>
          </section>
        </main>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
