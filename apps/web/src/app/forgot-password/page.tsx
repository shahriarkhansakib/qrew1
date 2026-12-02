'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';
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
    <main className="qrew-container">
      <section className="qrew-card" style={{ maxWidth: '500px', margin: '0 auto' }}>
        <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link href="/login" className="qrew-btn qrew-btn-secondary">
            ← Back to sign in
          </Link>
          <Link href="/" className="qrew-btn qrew-btn-secondary">
            Home
          </Link>
        </div>

        <h1>Reset your password</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Enter your email address and we will send you a link to set a new password.
        </p>

        {errorMessage ? (
          <div role="alert" className="qrew-alert-error">
            {errorMessage}
          </div>
        ) : null}

        {submitted ? (
          <div data-testid="forgot-password-success" className="qrew-alert-success">
            If an account exists for <strong>{email.trim().toLowerCase()}</strong>, we sent a
            password reset link. Check your inbox and spam folder.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="qrew-form">
            <div className="qrew-field">
              <label htmlFor="forgot-email">Work email</label>
              <input
                id="forgot-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="asif@company.com"
              />
            </div>

            <button type="submit" className="qrew-btn" disabled={submitting}>
              {submitting ? 'Sending reset link...' : 'Send reset link'}
            </button>
          </form>
        )}

        <p style={{ marginTop: '1rem', fontSize: '0.9rem' }}>
          Remembered your password? <Link href="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
