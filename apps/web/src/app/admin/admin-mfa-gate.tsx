'use client';

import type { AuthenticatedUserDto, PlatformRoleKeyDto } from '@qrew/contracts';
import { CheckCircle2, KeyRound, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { PasswordInput } from '@/components/password-input';
import { ThemeToggleButton } from '@/components/theme-provider';
import { BrandMark } from '@/components/ui/brand-mark';
import { CopyButton } from '@/components/ui/copy-button';
import { StatusBadge } from '@/components/ui/status-badge';
import { AlertBanner } from '@/components/ui/toast-banner';
import { authClient } from '@/lib/auth-client';
import { extractTotpSecret } from '@/lib/ui-utils';

interface AdminMfaGateProps {
  readonly user: AuthenticatedUserDto;
  readonly roleKey: PlatformRoleKeyDto;
}

export function AdminMfaGate({ user, roleKey }: AdminMfaGateProps) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [totpURI, setTotpURI] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<readonly string[]>([]);
  const [verificationCode, setVerificationCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const secret = totpURI ? extractTotpSecret(totpURI) : null;

  async function handleSignOut() {
    await authClient.signOut();
    router.push('/login');
    router.refresh();
  }

  async function handleEnableMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await authClient.twoFactor.enable({ password });
      if (result.error) {
        setErrorMessage(result.error.message ?? 'Unable to initialize authenticator setup');
        return;
      }

      const data = result.data as { totpURI?: string; backupCodes?: string[] } | null;
      if (!data?.totpURI) {
        setErrorMessage('Authenticator setup response did not include a TOTP URI');
        return;
      }

      setTotpURI(data.totpURI);
      setBackupCodes(Array.isArray(data.backupCodes) ? data.backupCodes : []);
      setPassword('');
    } catch {
      setErrorMessage('Network error while setting up MFA');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyTotp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await authClient.twoFactor.verifyTotp({
        code: verificationCode.trim(),
      });

      if (result.error) {
        setErrorMessage(result.error.message ?? 'Invalid 6-digit verification code');
        return;
      }

      router.refresh();
    } catch {
      setErrorMessage('Network error while verifying TOTP code');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      data-workspace="platform"
      className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      <header className="border-b border-[var(--border-default)] bg-[var(--bg-canvas)]/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-[60px] max-w-4xl flex-wrap items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark subtitle="Platform Security Gate" />
            <div className="hidden h-6 w-px bg-[var(--border-default)] sm:block" />
            <div className="text-xs text-[var(--text-muted)]" data-testid="admin-user-email">
              Signed in as <strong className="text-[var(--text-primary)]">{user.email}</strong> ·{' '}
              <StatusBadge value={roleKey} testId="admin-role-badge" />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggleButton variant="topbar" />
            <button type="button" className="qrew-btn-secondary" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <section className="qrew-card-surface overflow-hidden" data-testid="admin-mfa-gate">
          <div className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] px-6 py-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]">
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                  Multi-Factor Authentication Required
                </h1>
                <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">
                  Platform administrators must enable TOTP two-factor authentication before
                  accessing platform controls. Customer workspaces are disabled for platform admin
                  accounts.
                </p>
              </div>
            </div>

            {/* Step Indicator */}
            <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
              <div
                className={`flex items-center gap-2 rounded-md border px-3 py-2 font-medium ${
                  !totpURI
                    ? 'border-[var(--text-link)] bg-[var(--accent-subtle)] text-[var(--text-link)]'
                    : 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Step 1 · Confirm Identity</span>
              </div>
              <div
                className={`flex items-center gap-2 rounded-md border px-3 py-2 font-medium ${
                  totpURI
                    ? 'border-[var(--text-link)] bg-[var(--accent-subtle)] text-[var(--text-link)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                }`}
              >
                <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Step 2 · Verify TOTP Code</span>
              </div>
            </div>
          </div>

          <div className="space-y-5 p-6 sm:p-8">
            {errorMessage ? (
              <AlertBanner
                tone="error"
                message={errorMessage}
                onDismiss={() => setErrorMessage(null)}
              />
            ) : null}

            {!totpURI ? (
              <form onSubmit={handleEnableMfa} className="max-w-md space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="mfa-password" className="qrew-label">
                    Confirm current password
                  </label>
                  <PasswordInput
                    id="mfa-password"
                    name="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={setPassword}
                  />
                </div>

                <button type="submit" className="qrew-btn-primary" disabled={submitting}>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{submitting ? 'Generating setup key...' : 'Set up authenticator app'}</span>
                </button>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="qrew-nested-surface p-5">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    1. Save authenticator secret &amp; backup codes
                  </h2>

                  {secret ? (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2">
                      <div className="text-xs">
                        <span className="text-[var(--text-muted)]">Manual setup key: </span>
                        <code
                          data-testid="mfa-secret"
                          className="font-mono font-semibold text-[var(--text-link)]"
                        >
                          {secret}
                        </code>
                      </div>
                      <CopyButton value={secret} label="Copy key" />
                    </div>
                  ) : null}

                  <div className="mt-3 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] p-3">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--text-muted)]">TOTP URI</span>
                      <CopyButton value={totpURI} label="Copy URI" />
                    </div>
                    <code
                      data-testid="mfa-totp-uri"
                      className="block font-mono text-xs break-all text-[var(--text-primary)]"
                    >
                      {totpURI}
                    </code>
                  </div>

                  {backupCodes.length > 0 ? (
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <strong className="text-xs text-[var(--text-primary)]">
                          Backup recovery codes
                        </strong>
                        <CopyButton value={backupCodes.join('\n')} label="Copy all" />
                      </div>
                      <ul
                        data-testid="mfa-backup-codes"
                        className="grid grid-cols-2 gap-2 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 text-xs"
                      >
                        {backupCodes.map((code) => (
                          <li key={code}>
                            <code className="font-mono text-[var(--text-primary)]">{code}</code>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>

                <form onSubmit={handleVerifyTotp} className="max-w-md space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="mfa-code" className="qrew-label">
                      2. Enter 6-digit verification code
                    </label>
                    <input
                      id="mfa-code"
                      name="verificationCode"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      placeholder="123456"
                      className="qrew-input font-mono tracking-widest"
                    />
                  </div>

                  <button type="submit" className="qrew-btn-primary" disabled={submitting}>
                    {submitting ? 'Verifying code...' : 'Verify and unlock Admin Panel'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
