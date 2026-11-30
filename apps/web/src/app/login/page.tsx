'use client';

import type { AccessContextDto } from '@qrew/contracts';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useState } from 'react';
import { PasswordInput } from '@/components/password-input';
import { authClient } from '@/lib/auth-client';
import { formatAuthErrorMessage, formatOAuthError } from '@/lib/auth-helpers';

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialOAuthError = formatOAuthError(
    searchParams.get('error'),
    searchParams.get('error_description'),
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaStep, setMfaStep] = useState(false);
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialOAuthError);

  async function redirectAfterAuth() {
    let target = '/dashboard';
    try {
      const res = await fetch('/api/v1/access-context', {
        method: 'GET',
        credentials: 'same-origin',
      });
      if (res.ok) {
        const access = (await res.json()) as AccessContextDto;
        if (access.principalType === 'admin') {
          target = '/admin';
        }
      }
    } catch {
      // Fall back to /dashboard; SSR guard will redirect appropriately.
    }

    router.push(target);
    router.refresh();
  }

  async function handleEmailSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setUnverifiedEmail(null);
    setResendSuccess(false);

    const normalizedEmail = email.trim();
    try {
      const result = await authClient.signIn.email({
        email: normalizedEmail,
        password,
      });

      if (result.error) {
        if (result.error.code === 'EMAIL_NOT_VERIFIED' || result.error.status === 403) {
          setUnverifiedEmail(normalizedEmail.toLowerCase());
          setErrorMessage('Please verify your email address before signing in.');
          return;
        }
        setErrorMessage(formatAuthErrorMessage(result.error, 'Invalid email or password'));
        return;
      }

      if (
        result.data &&
        typeof result.data === 'object' &&
        'twoFactorRedirect' in result.data &&
        result.data.twoFactorRedirect === true
      ) {
        setMfaStep(true);
        return;
      }

      await redirectAfterAuth();
    } catch {
      setErrorMessage('Network error while signing in');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendVerification() {
    if (!unverifiedEmail) return;
    setResendingVerification(true);
    setErrorMessage(null);
    setResendSuccess(false);

    try {
      const result = await authClient.sendVerificationEmail({
        email: unverifiedEmail,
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
      setResendingVerification(false);
    }
  }

  async function handleMfaVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const trimmedCode = mfaCode.trim();
      const result = useBackupCode
        ? await authClient.twoFactor.verifyBackupCode({ code: trimmedCode })
        : await authClient.twoFactor.verifyTotp({ code: trimmedCode });

      if (result.error) {
        setErrorMessage(formatAuthErrorMessage(result.error, 'Invalid verification code'));
        return;
      }

      await redirectAfterAuth();
    } catch {
      setErrorMessage('Network error while verifying 2FA code');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setErrorMessage(null);
    setUnverifiedEmail(null);
    setGoogleSubmitting(true);

    try {
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL: '/dashboard',
        errorCallbackURL: '/login',
      });

      if (result.error) {
        setErrorMessage(formatAuthErrorMessage(result.error, 'Unable to start Google sign-in'));
      }
    } catch {
      setErrorMessage('Network error while starting Google sign-in');
    } finally {
      setGoogleSubmitting(false);
    }
  }

  return (
    <main className="qrew-container">
      <section className="qrew-card" style={{ maxWidth: '500px', margin: '0 auto' }}>
        <div style={{ marginBottom: '1rem' }}>
          <Link href="/" className="qrew-btn qrew-btn-secondary">
            ← Back to home
          </Link>
        </div>

        <h1>{mfaStep ? 'Two-factor verification' : 'Sign in to Qrew'}</h1>

        {errorMessage ? (
          <div role="alert" className="qrew-alert-error">
            <div>{errorMessage}</div>
            {unverifiedEmail ? (
              <div style={{ marginTop: '0.65rem' }}>
                <button
                  type="button"
                  className="qrew-btn qrew-btn-secondary"
                  data-testid="login-resend-verification-btn"
                  disabled={resendingVerification}
                  onClick={handleResendVerification}
                >
                  {resendingVerification ? 'Sending...' : 'Resend verification email'}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {resendSuccess ? (
          <div data-testid="login-resend-verification-success" className="qrew-alert-success">
            A new verification link has been sent to <strong>{unverifiedEmail}</strong>.
          </div>
        ) : null}

        {mfaStep ? (
          <form onSubmit={handleMfaVerify} className="qrew-form">
            <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--muted)' }}>
              {useBackupCode
                ? 'Enter one of your backup recovery codes to continue.'
                : 'Enter the 6-digit code from your authenticator app to continue.'}
            </p>

            <div className="qrew-field">
              <label htmlFor="login-totp">
                {useBackupCode ? 'Backup recovery code' : 'Authenticator code'}
              </label>
              <input
                id="login-totp"
                data-testid="login-totp-input"
                name="mfaCode"
                type="text"
                inputMode={useBackupCode ? 'text' : 'numeric'}
                autoComplete="one-time-code"
                required
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder={useBackupCode ? 'xxxxxxxx' : '123456'}
              />
            </div>

            <button type="submit" className="qrew-btn" disabled={submitting}>
              {submitting ? 'Verifying...' : 'Verify and sign in'}
            </button>

            <button
              type="button"
              className="qrew-btn qrew-btn-secondary"
              onClick={() => {
                setErrorMessage(null);
                setMfaCode('');
                setUseBackupCode((prev) => !prev);
              }}
            >
              {useBackupCode ? 'Use authenticator code instead' : 'Use a backup recovery code'}
            </button>
          </form>
        ) : (
          <>
            <form onSubmit={handleEmailSignIn} className="qrew-form">
              <div className="qrew-field">
                <label htmlFor="login-email">Email</label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="asif@company.com"
                />
              </div>

              <div className="qrew-field">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                  }}
                >
                  <label htmlFor="login-password">Password</label>
                  <Link
                    href="/forgot-password"
                    data-testid="forgot-password-link"
                    style={{ fontSize: '0.85rem' }}
                  >
                    Forgot password?
                  </Link>
                </div>
                <PasswordInput
                  id="login-password"
                  name="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={setPassword}
                />
              </div>

              <button type="submit" className="qrew-btn" disabled={submitting || googleSubmitting}>
                {submitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <div style={{ marginTop: '1rem', maxWidth: '420px' }}>
              <button
                type="button"
                className="qrew-btn qrew-btn-secondary"
                style={{ width: '100%' }}
                data-testid="google-signin-btn"
                disabled={submitting || googleSubmitting}
                onClick={handleGoogleSignIn}
              >
                {googleSubmitting ? 'Redirecting to Google...' : 'Continue with Google'}
              </button>
            </div>

            <div style={{ marginTop: '1rem', fontSize: '0.9rem', display: 'grid', gap: '0.35rem' }}>
              <p style={{ margin: 0 }}>
                New to Qrew? <Link href="/register">Create an account</Link>
              </p>
              <p style={{ margin: 0 }}>
                Need a verification link?{' '}
                <Link href="/verify-email" data-testid="resend-verification-link">
                  Resend verification email
                </Link>
              </p>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="qrew-container">
          <section className="qrew-card" style={{ maxWidth: '500px', margin: '0 auto' }}>
            <h1>Sign in to Qrew</h1>
            <p>Loading...</p>
          </section>
        </main>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
