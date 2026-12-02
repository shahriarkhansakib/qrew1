'use client';

import type { AuthenticatedUserDto } from '@qrew/contracts';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useCallback, useEffect, useState } from 'react';
import { PasswordInput } from '@/components/password-input';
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

  return (
    <main className="qrew-container" data-testid="customer-security-page">
      <header
        className="qrew-card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>Account & Security</h1>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.95rem' }}>
            Signed in as <strong>{initialUser.email}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Link href="/dashboard" className="qrew-btn qrew-btn-secondary">
            ← Back to workspace
          </Link>
          <button type="button" className="qrew-btn qrew-btn-secondary" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </header>

      {errorMessage ? (
        <div role="alert" data-testid="security-error" className="qrew-alert-error">
          {errorMessage}
        </div>
      ) : null}

      {successMessage ? (
        <div data-testid="security-success" className="qrew-alert-success">
          {successMessage}
        </div>
      ) : null}

      <div className="qrew-grid">
        <section className="qrew-card" data-testid="customer-mfa-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
            }}
          >
            <h2 style={{ marginTop: 0, marginBottom: '0.5rem' }}>Two-Factor Authentication</h2>
            <span className="qrew-badge" data-testid="customer-mfa-status">
              {mfaEnabled ? 'Enabled' : 'Disabled'}
            </span>
          </div>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 0 }}>
            Protect your Qrew account with a TOTP authenticator app and single-use backup codes.
          </p>

          {!mfaEnabled ? (
            !totpURI ? (
              <form onSubmit={handleEnableMfa} className="qrew-form">
                {hasCredentialAccount ? (
                  <div className="qrew-field">
                    <label htmlFor="customer-mfa-password">Confirm current password</label>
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

                <button type="submit" className="qrew-btn" disabled={submittingMfa}>
                  {submittingMfa ? 'Generating setup key...' : 'Set up authenticator app'}
                </button>
              </form>
            ) : (
              <div style={{ display: 'grid', gap: '1rem' }}>
                <div
                  className="qrew-card"
                  style={{ marginBottom: 0, background: 'var(--bg-canvas)' }}
                >
                  <h3 style={{ marginTop: 0, fontSize: '1rem' }}>
                    1. Add key to your authenticator app
                  </h3>
                  {totpSecret ? (
                    <p style={{ margin: '0.35rem 0' }}>
                      Manual setup key: <code data-testid="customer-mfa-secret">{totpSecret}</code>
                    </p>
                  ) : null}
                  <p style={{ margin: '0.35rem 0', wordBreak: 'break-all', fontSize: '0.85rem' }}>
                    TOTP URI: <code data-testid="customer-mfa-totp-uri">{totpURI}</code>
                  </p>
                  {initialBackupCodes.length > 0 ? (
                    <div style={{ marginTop: '0.75rem' }}>
                      <strong style={{ fontSize: '0.85rem' }}>
                        Save these backup recovery codes:
                      </strong>
                      <ul
                        data-testid="customer-mfa-backup-codes"
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                          gap: '0.35rem',
                          paddingLeft: '1.25rem',
                          marginBottom: 0,
                          fontSize: '0.85rem',
                        }}
                      >
                        {initialBackupCodes.map((code) => (
                          <li key={code}>
                            <code>{code}</code>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>

                <form onSubmit={handleVerifyTotp} className="qrew-form">
                  <div className="qrew-field">
                    <label htmlFor="customer-mfa-code">2. Enter 6-digit verification code</label>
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
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <button type="submit" className="qrew-btn" disabled={submittingMfa}>
                      {submittingMfa ? 'Verifying...' : 'Verify and enable 2FA'}
                    </button>
                    <button
                      type="button"
                      className="qrew-btn qrew-btn-secondary"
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
            <div style={{ display: 'grid', gap: '1.25rem' }}>
              {regeneratedCodes.length > 0 ? (
                <div
                  className="qrew-card"
                  style={{ marginBottom: 0, background: 'var(--bg-canvas)' }}
                >
                  <strong style={{ fontSize: '0.9rem' }}>Your current backup recovery codes</strong>
                  <p
                    style={{
                      margin: '0.25rem 0 0.5rem',
                      fontSize: '0.85rem',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Store these somewhere safe. Each code can be used once if you lose access to
                    your authenticator app.
                  </p>
                  <ul
                    data-testid="customer-mfa-active-backup-codes"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                      gap: '0.35rem',
                      paddingLeft: '1.25rem',
                      marginBottom: 0,
                      fontSize: '0.85rem',
                    }}
                  >
                    {regeneratedCodes.map((code) => (
                      <li key={code}>
                        <code>{code}</code>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <form
                onSubmit={handleRegenerateBackupCodes}
                className="qrew-form"
                data-testid="regenerate-backup-codes-form"
              >
                <h3 style={{ margin: 0, fontSize: '1rem' }}>Regenerate backup codes</h3>
                {hasCredentialAccount ? (
                  <div className="qrew-field">
                    <label htmlFor="customer-mfa-regen-password">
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
                  className="qrew-btn qrew-btn-secondary"
                  data-testid="regenerate-backup-codes-btn"
                  disabled={submittingMfa}
                >
                  {submittingMfa ? 'Generating...' : 'Regenerate backup codes'}
                </button>
              </form>

              <hr
                style={{ border: 'none', borderTop: '1px solid var(--border-default)', margin: 0 }}
              />

              <form
                onSubmit={handleDisableMfa}
                className="qrew-form"
                data-testid="disable-mfa-form"
              >
                <h3 style={{ margin: 0, fontSize: '1rem' }}>Disable two-factor authentication</h3>
                {hasCredentialAccount ? (
                  <div className="qrew-field">
                    <label htmlFor="customer-mfa-disable-password">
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
                  className="qrew-btn qrew-btn-secondary"
                  data-testid="disable-mfa-btn"
                  disabled={submittingMfa}
                >
                  {submittingMfa ? 'Disabling...' : 'Disable 2FA'}
                </button>
              </form>
            </div>
          )}
        </section>

        <div style={{ display: 'grid', gap: '1.25rem', alignContent: 'start' }}>
          <section
            className="qrew-card"
            style={{ marginBottom: 0 }}
            data-testid="connected-accounts-card"
          >
            <h2 style={{ marginTop: 0 }}>Connected Accounts</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 0 }}>
              Manage sign-in methods linked to <strong>{initialUser.email}</strong>.
            </p>

            {!accountsLoaded ? (
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                Loading connected accounts...
              </p>
            ) : (
              <div style={{ display: 'grid', gap: '0.9rem' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.75rem',
                    border: '1px solid var(--border-default)',
                    borderRadius: '6px',
                  }}
                >
                  <div>
                    <strong>Email & Password</strong>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {hasCredentialAccount ? 'Enabled' : 'Not set'}
                    </div>
                  </div>
                  <span className="qrew-badge">
                    {hasCredentialAccount ? 'Connected' : 'Inactive'}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.75rem',
                    border: '1px solid var(--border-default)',
                    borderRadius: '6px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong>Google</strong>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {googleAccount ? 'Linked to this Qrew account' : 'Not linked'}
                    </div>
                  </div>
                  {googleAccount ? (
                    <button
                      type="button"
                      className="qrew-btn qrew-btn-secondary"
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
                      className="qrew-btn qrew-btn-secondary"
                      data-testid="link-google-btn"
                      disabled={submittingOAuth}
                      onClick={handleLinkGoogle}
                    >
                      {submittingOAuth ? 'Redirecting to Google...' : 'Link Google account'}
                    </button>
                  )}
                </div>

                {googleAccount && accounts.length <= 1 ? (
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Set a password via <Link href="/forgot-password">password reset</Link> before
                    disconnecting Google.
                  </p>
                ) : null}
              </div>
            )}
          </section>

          <section
            className="qrew-card"
            style={{ marginBottom: 0 }}
            data-testid="password-settings-card"
          >
            <h2 style={{ marginTop: 0 }}>Password</h2>
            {hasCredentialAccount ? (
              <form onSubmit={handleChangePassword} className="qrew-form">
                <div className="qrew-field">
                  <label htmlFor="change-current-password">Current password</label>
                  <PasswordInput
                    id="change-current-password"
                    name="currentPassword"
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={setCurrentPassword}
                  />
                </div>

                <div className="qrew-field">
                  <label htmlFor="change-new-password">New password</label>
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

                <div className="qrew-field">
                  <label htmlFor="change-confirm-password">Confirm new password</label>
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

                <button type="submit" className="qrew-btn" disabled={submittingPassword}>
                  {submittingPassword ? 'Updating password...' : 'Update password'}
                </button>
              </form>
            ) : (
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  You sign in with Google and do not have a password set yet.
                </p>
                <Link href="/forgot-password" className="qrew-btn qrew-btn-secondary">
                  Set a password via email
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

export function CustomerSecuritySettings({ initialUser }: CustomerSecuritySettingsProps) {
  return (
    <Suspense
      fallback={
        <main className="qrew-container">
          <section className="qrew-card">
            <h1>Account & Security</h1>
            <p>Loading...</p>
          </section>
        </main>
      }
    >
      <SecuritySettingsContent initialUser={initialUser} />
    </Suspense>
  );
}
