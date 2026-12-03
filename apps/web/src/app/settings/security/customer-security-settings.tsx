'use client';

import type { AuthenticatedUserDto } from '@qrew/contracts';
import { ArrowLeft, KeyRound, LayoutDashboard, Link2, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useCallback, useEffect, useState } from 'react';
import { PasswordInput } from '@/components/password-input';
import { AppShell, type AppShellNavItem } from '@/components/ui/app-shell';
import { StatusBadge } from '@/components/ui/status-badge';
import { AlertBanner } from '@/components/ui/toast-banner';
import { authClient } from '@/lib/auth-client';
import { extractTotpSecret, formatAuthErrorMessage, formatOAuthError } from '@/lib/auth-helpers';

interface LinkedAccountItem {
  readonly id: string;
  readonly providerId: string;
  readonly accountId: string;
}

interface CustomerSecuritySettingsProps {
  readonly initialUser: AuthenticatedUserDto;
}

function SecuritySettingsContent({ initialUser }: CustomerSecuritySettingsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const linkedParam = searchParams.get('linked');
  const oauthError = formatOAuthError(
    searchParams.get('error'),
    searchParams.get('error_description'),
  );

  const [mfaEnabled, setMfaEnabled] = useState(initialUser.mfaEnabled);
  const [accounts, setAccounts] = useState<readonly LinkedAccountItem[]>([]);
  const [accountsLoaded, setAccountsLoaded] = useState(false);

  // 2FA setup / management state
  const [setupPassword, setSetupPassword] = useState('');
  const [totpURI, setTotpURI] = useState<string | null>(null);
  const [initialBackupCodes, setInitialBackupCodes] = useState<readonly string[]>([]);
  const [verificationCode, setVerificationCode] = useState('');

  const [regenPassword, setRegenPassword] = useState('');
  const [regeneratedCodes, setRegeneratedCodes] = useState<readonly string[]>([]);
  const [disablePassword, setDisablePassword] = useState('');
  const [submittingMfa, setSubmittingMfa] = useState(false);

  // OAuth linking state
  const [submittingOAuth, setSubmittingOAuth] = useState(false);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [submittingPassword, setSubmittingPassword] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(oauthError);
  const [successMessage, setSuccessMessage] = useState<string | null>(
    linkedParam === 'google' ? 'Google account linked successfully.' : null,
  );

  const hasCredentialAccount =
    !accountsLoaded || accounts.some((acc) => acc.providerId === 'credential');
  const googleAccount = accounts.find((acc) => acc.providerId === 'google') ?? null;
  const totpSecret = totpURI ? extractTotpSecret(totpURI) : null;

  const loadAccounts = useCallback(async () => {
    try {
      const result = await authClient.listAccounts();
      if (result.error) {
        return;
      }
      if (Array.isArray(result.data)) {
        setAccounts(
          result.data.map((acc) => ({
            id: acc.id,
            providerId: acc.providerId,
            accountId: acc.accountId,
          })),
        );
      }
    } catch {
      // Non-fatal; default to safe credential-required mode if fetch fails.
    } finally {
      setAccountsLoaded(true);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  async function handleSignOut() {
    await authClient.signOut();
    router.push('/login');
    router.refresh();
  }

  async function handleEnableMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittingMfa(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const result = await authClient.twoFactor.enable(
        hasCredentialAccount ? { password: setupPassword } : {},
      );
      if (result.error) {
        setErrorMessage(formatAuthErrorMessage(result.error, 'Unable to initialize 2FA setup'));
        return;
      }

      const data = result.data as { totpURI?: string; backupCodes?: string[] } | null;
      if (!data?.totpURI) {
        setErrorMessage('Authenticator setup response did not include a TOTP URI');
        return;
      }

      setTotpURI(data.totpURI);
      setInitialBackupCodes(Array.isArray(data.backupCodes) ? data.backupCodes : []);
      setSetupPassword('');
    } catch {
      setErrorMessage('Network error while setting up 2FA');
    } finally {
      setSubmittingMfa(false);
    }
  }

  async function handleVerifyTotp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittingMfa(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const result = await authClient.twoFactor.verifyTotp({
        code: verificationCode.trim(),
      });
      if (result.error) {
        setErrorMessage(formatAuthErrorMessage(result.error, 'Invalid 6-digit verification code'));
        return;
      }

      setMfaEnabled(true);
      setTotpURI(null);
      setVerificationCode('');
      setRegeneratedCodes(initialBackupCodes);
      setInitialBackupCodes([]);
      setSuccessMessage('Two-factor authentication is now enabled on your account.');
      router.refresh();
    } catch {
      setErrorMessage('Network error while verifying TOTP code');
    } finally {
      setSubmittingMfa(false);
    }
  }

  async function handleRegenerateBackupCodes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittingMfa(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const result = await authClient.twoFactor.generateBackupCodes(
        hasCredentialAccount ? { password: regenPassword } : {},
      );
      if (result.error) {
        setErrorMessage(
          formatAuthErrorMessage(result.error, 'Unable to regenerate backup recovery codes'),
        );
        return;
      }

      const data = result.data as { backupCodes?: string[] } | null;
      setRegeneratedCodes(Array.isArray(data?.backupCodes) ? data.backupCodes : []);
      setRegenPassword('');
      setSuccessMessage(
        'Generated new backup recovery codes. Any previously issued backup codes are now invalid.',
      );
    } catch {
      setErrorMessage('Network error while regenerating backup codes');
    } finally {
      setSubmittingMfa(false);
    }
  }

  async function handleDisableMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittingMfa(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const result = await authClient.twoFactor.disable(
        hasCredentialAccount ? { password: disablePassword } : {},
      );
      if (result.error) {
        setErrorMessage(formatAuthErrorMessage(result.error, 'Unable to disable 2FA'));
        return;
      }

      setMfaEnabled(false);
      setDisablePassword('');
      setRegeneratedCodes([]);
      setSuccessMessage('Two-factor authentication has been disabled.');
      router.refresh();
    } catch {
      setErrorMessage('Network error while disabling 2FA');
    } finally {
      setSubmittingMfa(false);
    }
  }

  async function handleLinkGoogle() {
    setSubmittingOAuth(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const result = await authClient.linkSocial({
        provider: 'google',
        callbackURL: '/settings/security?linked=google',
        errorCallbackURL: '/settings/security',
      });
      if (result.error) {
        setErrorMessage(
          formatAuthErrorMessage(result.error, 'Unable to start Google account linking'),
        );
      }
    } catch {
      setErrorMessage('Network error while starting Google account linking');
    } finally {
      setSubmittingOAuth(false);
    }
  }

  async function handleUnlinkGoogle() {
    if (!googleAccount) return;
    setSubmittingOAuth(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const result = await authClient.unlinkAccount({
        accountId: googleAccount.id,
      });
      if (result.error) {
        setErrorMessage(
          formatAuthErrorMessage(result.error, 'Unable to disconnect Google account'),
        );
        return;
      }

      setSuccessMessage('Google account disconnected.');
      await loadAccounts();
    } catch {
      setErrorMessage('Network error while disconnecting Google account');
    } finally {
      setSubmittingOAuth(false);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setErrorMessage('New passwords do not match.');
      return;
    }

    setSubmittingPassword(true);
    try {
      const result = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });
      if (result.error) {
        setErrorMessage(formatAuthErrorMessage(result.error, 'Unable to change password'));
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setSuccessMessage('Password updated and other active sessions signed out.');
    } catch {
      setErrorMessage('Network error while updating password');
    } finally {
      setSubmittingPassword(false);
    }
  }

  const navItems: AppShellNavItem[] = [
    {
      key: 'dashboard',
      label: 'Workspace Hub',
      href: '/dashboard',
      icon: <LayoutDashboard className="h-[18px] w-[18px]" aria-hidden="true" />,
    },
    {
      key: 'security',
      label: 'Account & Security',
      href: '/settings/security',
      icon: <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />,
      active: true,
      dividerBefore: true,
    },
  ];

  return (
    <AppShell
      workspace="tenant"
      scopeLabel="Account & Security"
      domainBadgeText="url: qrew.com/settings/security"
      title="Account & Security"
      subtitle={
        <>
          Signed in as <strong className="text-[var(--text-primary)]">{initialUser.email}</strong>
        </>
      }
      navItems={navItems}
      headerActions={
        <Link href="/dashboard" className="qrew-btn-secondary">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to workspace</span>
        </Link>
      }
      onSignOut={handleSignOut}
      testId="customer-security-page"
    >
      <div className="space-y-6">
        {errorMessage ? (
          <AlertBanner
            tone="error"
            testId="security-error"
            message={errorMessage}
            onDismiss={() => setErrorMessage(null)}
          />
        ) : null}

        {successMessage ? (
          <AlertBanner
            tone="success"
            testId="security-success"
            message={successMessage}
            onDismiss={() => setSuccessMessage(null)}
          />
        ) : null}

        <div className="grid items-start gap-6 lg:grid-cols-2">
          <section className="qrew-card-surface min-w-0 p-6" data-testid="customer-mfa-card">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-[var(--text-link)]"
                  aria-hidden="true"
                />
                <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                  Two-Factor Authentication
                </h2>
              </div>
              <StatusBadge
                value={mfaEnabled ? 'Enabled' : 'Disabled'}
                testId="customer-mfa-status"
              />
            </div>

            <p className="mb-5 text-[13px] leading-relaxed text-[var(--text-muted)]">
              Protect your Qrew account with a TOTP authenticator app and single-use backup codes.
            </p>

            {!mfaEnabled ? (
              !totpURI ? (
                <form onSubmit={handleEnableMfa} className="space-y-4">
                  {hasCredentialAccount ? (
                    <div className="space-y-1.5">
                      <label htmlFor="customer-mfa-password" className="qrew-label">
                        Confirm current password
                      </label>
                      <PasswordInput
                        id="customer-mfa-password"
                        name="setupPassword"
                        required
                        autoComplete="current-password"
                        value={setupPassword}
                        onChange={setSetupPassword}
                      />
                    </div>
                  ) : null}

                  <button type="submit" className="qrew-btn-primary" disabled={submittingMfa}>
                    {submittingMfa ? 'Generating setup key...' : 'Set up authenticator app'}
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="qrew-nested-surface min-w-0 space-y-3 p-4">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      1. Add key to your authenticator app
                    </h3>
                    {totpSecret ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        Manual setup key:{' '}
                        <code
                          data-testid="customer-mfa-secret"
                          className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[var(--text-primary)] break-all"
                        >
                          {totpSecret}
                        </code>
                      </p>
                    ) : null}
                    <p className="break-all text-xs text-[var(--text-muted)]">
                      TOTP URI:{' '}
                      <code
                        data-testid="customer-mfa-totp-uri"
                        className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[var(--text-primary)]"
                      >
                        {totpURI}
                      </code>
                    </p>
                    {initialBackupCodes.length > 0 ? (
                      <div className="pt-1">
                        <strong className="block text-xs font-semibold text-[var(--text-primary)]">
                          Save these backup recovery codes:
                        </strong>
                        <ul
                          data-testid="customer-mfa-backup-codes"
                          className="mt-2 grid grid-cols-2 gap-1.5 pl-4 text-xs text-[var(--text-primary)]"
                        >
                          {initialBackupCodes.map((code) => (
                            <li key={code}>
                              <code className="font-mono">{code}</code>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>

                  <form onSubmit={handleVerifyTotp} className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="customer-mfa-code" className="qrew-label">
                        2. Enter 6-digit verification code
                      </label>
                      <input
                        id="customer-mfa-code"
                        data-testid="customer-mfa-code-input"
                        name="verificationCode"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        required
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value)}
                        placeholder="123456"
                        className="qrew-input"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <button type="submit" className="qrew-btn-primary" disabled={submittingMfa}>
                        {submittingMfa ? 'Verifying...' : 'Verify and enable 2FA'}
                      </button>
                      <button
                        type="button"
                        className="qrew-btn-secondary"
                        onClick={() => {
                          setTotpURI(null);
                          setInitialBackupCodes([]);
                          setVerificationCode('');
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )
            ) : (
              <div className="space-y-5">
                {regeneratedCodes.length > 0 ? (
                  <div className="qrew-nested-surface min-w-0 space-y-2 p-4">
                    <strong className="block text-[13px] font-semibold text-[var(--text-primary)]">
                      Your current backup recovery codes
                    </strong>
                    <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                      Store these somewhere safe. Each code can be used once if you lose access to
                      your authenticator app.
                    </p>
                    <ul
                      data-testid="customer-mfa-active-backup-codes"
                      className="grid grid-cols-2 gap-1.5 pl-4 text-xs text-[var(--text-primary)]"
                    >
                      {regeneratedCodes.map((code) => (
                        <li key={code}>
                          <code className="font-mono">{code}</code>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <form
                  onSubmit={handleRegenerateBackupCodes}
                  className="space-y-3"
                  data-testid="regenerate-backup-codes-form"
                >
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Regenerate backup codes
                  </h3>
                  {hasCredentialAccount ? (
                    <div className="space-y-1.5">
                      <label htmlFor="customer-mfa-regen-password" className="qrew-label">
                        Confirm password to regenerate backup codes
                      </label>
                      <PasswordInput
                        id="customer-mfa-regen-password"
                        name="regenPassword"
                        required
                        autoComplete="current-password"
                        value={regenPassword}
                        onChange={setRegenPassword}
                      />
                    </div>
                  ) : null}
                  <button
                    type="submit"
                    className="qrew-btn-secondary"
                    data-testid="regenerate-backup-codes-btn"
                    disabled={submittingMfa}
                  >
                    {submittingMfa ? 'Generating...' : 'Regenerate backup codes'}
                  </button>
                </form>

                <hr className="border-0 border-t border-[var(--border-subtle)]" />

                <form
                  onSubmit={handleDisableMfa}
                  className="space-y-3"
                  data-testid="disable-mfa-form"
                >
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Disable two-factor authentication
                  </h3>
                  {hasCredentialAccount ? (
                    <div className="space-y-1.5">
                      <label htmlFor="customer-mfa-disable-password" className="qrew-label">
                        Confirm password to disable 2FA
                      </label>
                      <PasswordInput
                        id="customer-mfa-disable-password"
                        name="disablePassword"
                        required
                        autoComplete="current-password"
                        value={disablePassword}
                        onChange={setDisablePassword}
                      />
                    </div>
                  ) : null}
                  <button
                    type="submit"
                    className="qrew-btn-danger-soft"
                    data-testid="disable-mfa-btn"
                    disabled={submittingMfa}
                  >
                    {submittingMfa ? 'Disabling...' : 'Disable 2FA'}
                  </button>
                </form>
              </div>
            )}
          </section>

          <div className="grid min-w-0 content-start gap-6">
            <section
              className="qrew-card-surface min-w-0 p-6"
              data-testid="connected-accounts-card"
            >
              <div className="mb-2 flex items-center gap-2.5">
                <Link2 className="h-4 w-4 shrink-0 text-[var(--text-link)]" aria-hidden="true" />
                <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                  Connected Accounts
                </h2>
              </div>
              <p className="mb-4 text-[13px] text-[var(--text-muted)]">
                Manage sign-in methods linked to{' '}
                <strong className="text-[var(--text-primary)]">{initialUser.email}</strong>.
              </p>

              {!accountsLoaded ? (
                <p className="text-[13px] text-[var(--text-muted)]">
                  Loading connected accounts...
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3.5">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                        Email &amp; Password
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {hasCredentialAccount ? 'Enabled' : 'Not set'}
                      </div>
                    </div>
                    <StatusBadge value={hasCredentialAccount ? 'Connected' : 'Inactive'} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3.5">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                        Google
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {googleAccount ? 'Linked to this Qrew account' : 'Not linked'}
                      </div>
                    </div>
                    {googleAccount ? (
                      <button
                        type="button"
                        className="qrew-btn-secondary"
                        data-testid="unlink-google-btn"
                        disabled={submittingOAuth || accounts.length <= 1}
                        onClick={handleUnlinkGoogle}
                        title={
                          accounts.length <= 1
                            ? 'Set a password before disconnecting your only sign-in method'
                            : undefined
                        }
                      >
                        {submittingOAuth ? 'Disconnecting...' : 'Disconnect Google'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="qrew-btn-secondary"
                        data-testid="link-google-btn"
                        disabled={submittingOAuth}
                        onClick={handleLinkGoogle}
                      >
                        {submittingOAuth ? 'Redirecting to Google...' : 'Link Google account'}
                      </button>
                    )}
                  </div>

                  {googleAccount && accounts.length <= 1 ? (
                    <p className="text-xs text-[var(--text-muted)]">
                      Set a password via{' '}
                      <Link
                        href="/forgot-password"
                        className="font-semibold text-[var(--text-link)] hover:underline"
                      >
                        password reset
                      </Link>{' '}
                      before disconnecting Google.
                    </p>
                  ) : null}
                </div>
              )}
            </section>

            <section className="qrew-card-surface min-w-0 p-6" data-testid="password-settings-card">
              <div className="mb-4 flex items-center gap-2.5">
                <KeyRound className="h-4 w-4 shrink-0 text-[var(--text-link)]" aria-hidden="true" />
                <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">Password</h2>
              </div>
              {hasCredentialAccount ? (
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="change-current-password" className="qrew-label">
                      Current password
                    </label>
                    <PasswordInput
                      id="change-current-password"
                      name="currentPassword"
                      required
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={setCurrentPassword}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="change-new-password" className="qrew-label">
                      New password
                    </label>
                    <PasswordInput
                      id="change-new-password"
                      name="newPassword"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={setNewPassword}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="change-confirm-password" className="qrew-label">
                      Confirm new password
                    </label>
                    <PasswordInput
                      id="change-confirm-password"
                      name="confirmNewPassword"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmNewPassword}
                      onChange={setConfirmNewPassword}
                    />
                  </div>

                  <button type="submit" className="qrew-btn-primary" disabled={submittingPassword}>
                    {submittingPassword ? 'Updating password...' : 'Update password'}
                  </button>
                </form>
              ) : (
                <div className="space-y-3">
                  <p className="text-[13px] text-[var(--text-muted)]">
                    You sign in with Google and do not have a password set yet.
                  </p>
                  <Link href="/forgot-password" className="qrew-btn-secondary">
                    Set a password via email
                  </Link>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export function CustomerSecuritySettings({ initialUser }: CustomerSecuritySettingsProps) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
          <section className="qrew-card-surface mx-auto max-w-5xl p-6">
            <h1 className="text-xl font-bold">Account &amp; Security</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">Loading...</p>
          </section>
        </main>
      }
    >
      <SecuritySettingsContent initialUser={initialUser} />
    </Suspense>
  );
}
