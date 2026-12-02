'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { formatAuthErrorMessage } from '@/lib/auth-helpers';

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

        <h1>Resend verification email</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Enter your email address to receive a fresh account verification link.
        </p>

        {errorMessage ? (
          <div role="alert" className="qrew-alert-error">
            {errorMessage}
          </div>
        ) : null}

        {sent ? (
          <div data-testid="verify-email-resend-success" className="qrew-alert-success">
            If an unverified account exists for <strong>{email.trim().toLowerCase()}</strong>, a new
            verification link has been sent to your inbox.
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="qrew-form">
          <div className="qrew-field">
            <label htmlFor="verify-email-input">Work email</label>
            <input
              id="verify-email-input"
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
            {submitting ? 'Sending verification email...' : 'Send verification email'}
          </button>
        </form>
      </section>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <main className="qrew-container">
          <section className="qrew-card" style={{ maxWidth: '500px', margin: '0 auto' }}>
            <h1>Resend verification email</h1>
            <p>Loading...</p>
          </section>
        </main>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
