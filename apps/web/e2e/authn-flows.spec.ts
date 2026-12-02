import { createHmac } from 'node:crypto';
import { type Browser, expect, test } from '@playwright/test';

const MAILPIT_API_URL = process.env.MAILPIT_API_URL ?? 'http://localhost:8029';
const WEB_PUBLIC_ORIGIN = process.env.WEB_PUBLIC_ORIGIN ?? 'http://localhost:3000';
const escapedOrigin = WEB_PUBLIC_ORIGIN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const VERIFY_EMAIL_URL_RE = new RegExp(`${escapedOrigin}/api/auth/verify-email\\?[^\\s"'<>]+`);
const RESET_PASSWORD_URL_RE = new RegExp(`${escapedOrigin}/api/auth/reset-password/[^\\s"'<>]+`);

interface MailpitSummaryMessage {
  ID: string;
  To: Array<{ Address: string }>;
  Subject: string;
}

interface MailpitListResponse {
  messages: MailpitSummaryMessage[];
}

interface MailpitMessageDetail {
  Text?: string;
  HTML?: string;
}

async function waitForMailpitUrl(params: {
  readonly email: string;
  readonly pattern: RegExp;
  readonly excludeMessageIds?: ReadonlySet<string>;
}): Promise<{ readonly id: string; readonly url: string }> {
  const deadline = Date.now() + 20_000;
  const normalizedTarget = params.email.toLowerCase();

  while (Date.now() < deadline) {
    const listRes = await fetch(`${MAILPIT_API_URL}/api/v1/messages?limit=50`);
    if (listRes.ok) {
      const data = (await listRes.json()) as MailpitListResponse;
      const match = data.messages.find(
        (msg) =>
          !params.excludeMessageIds?.has(msg.ID) &&
          msg.To.some((recipient) => recipient.Address.toLowerCase() === normalizedTarget),
      );

      if (match) {
        const detailRes = await fetch(`${MAILPIT_API_URL}/api/v1/message/${match.ID}`);
        if (detailRes.ok) {
          const detail = (await detailRes.json()) as MailpitMessageDetail;
          const bodyText = detail.Text ?? detail.HTML ?? '';
          const urlMatch = bodyText.match(params.pattern);
          if (urlMatch) {
            return {
              id: match.ID,
              url: urlMatch[0].replaceAll('&amp;', '&'),
            };
          }
        }
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(
    `Timed out waiting for Mailpit email matching ${params.pattern} for ${params.email}`,
  );
}

async function generateSafeTotpCode(totpUri: string): Promise<string> {
  const remainingSeconds = 30 - (Math.floor(Date.now() / 1000) % 30);
  if (remainingSeconds < 3) {
    await new Promise((resolve) => setTimeout(resolve, (remainingSeconds + 1) * 1000));
  }

  const url = new URL(totpUri);
  const secretBase32 = url.searchParams.get('secret');
  if (!secretBase32) {
    throw new Error(`Missing secret in TOTP URI: ${totpUri}`);
  }

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const char of secretBase32.toUpperCase().replace(/=+$/, '')) {
    const val = alphabet.indexOf(char);
    if (val >= 0) bits += val.toString(2).padStart(5, '0');
  }

  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(Number.parseInt(bits.slice(i, i + 8), 2));
  }

  const key = Buffer.from(bytes);
  const counter = Math.floor(Date.now() / 1000 / 30);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const hmac = createHmac('sha1', key).update(msg).digest();
  const offset = (hmac[hmac.length - 1] ?? 0) & 0x0f;
  const code =
    (((hmac[offset] ?? 0) & 0x7f) << 24) |
    (((hmac[offset + 1] ?? 0) & 0xff) << 16) |
    (((hmac[offset + 2] ?? 0) & 0xff) << 8) |
    ((hmac[offset + 3] ?? 0) & 0xff);
  return String(code % 1_000_000).padStart(6, '0');
}

test('completes resend verification, customer 2FA/backup-code lifecycle, OAuth linking UI, and forgot/reset password flow', async ({
  browser,
}: {
  browser: Browser;
}) => {
  const uniqueSuffix = `${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
  const email = `authn-e2e-${uniqueSuffix}@qrew.test`;
  const initialPassword = 'InitialStrong#2026!';
  const newPassword = 'ResetStrong#2026!';

  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // 1. Register and trigger resend verification email from /register
    await page.goto('/register');
    await page.getByLabel('Full name').fill('Authn E2E Customer');
    await page.getByLabel('Work email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(initialPassword);
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByTestId('register-success')).toBeVisible();
    const initialVerify = await waitForMailpitUrl({ email, pattern: VERIFY_EMAIL_URL_RE });

    await page.getByTestId('resend-verification-btn').click();
    await expect(page.getByTestId('resend-verification-success')).toBeVisible();

    const seenIds = new Set<string>([initialVerify.id]);
    const resentFromRegister = await waitForMailpitUrl({
      email,
      pattern: VERIFY_EMAIL_URL_RE,
      excludeMessageIds: seenIds,
    });
    seenIds.add(resentFromRegister.id);

    // 2. Unverified login shows inline resend button; resend and verify using the latest email link
    await page.goto('/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(initialPassword);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByTestId('login-resend-verification-btn')).toBeVisible();
    await page.getByTestId('login-resend-verification-btn').click();
    await expect(page.getByTestId('login-resend-verification-success')).toBeVisible();

    const resentFromLogin = await waitForMailpitUrl({
      email,
      pattern: VERIFY_EMAIL_URL_RE,
      excludeMessageIds: seenIds,
    });
    seenIds.add(resentFromLogin.id);

    await page.goto(resentFromLogin.url);
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId('dashboard-mfa-status')).toHaveText('Off');

    // 3. Navigate to /settings/security: inspect Google OAuth linking UI and enable TOTP 2FA
    await page.getByTestId('account-security-link').click();
    await expect(page).toHaveURL(/\/settings\/security/);
    await expect(page.getByTestId('customer-mfa-status')).toHaveText('Disabled');
    await expect(page.getByTestId('link-google-btn')).toBeVisible();

    await page.locator('#customer-mfa-password').fill(initialPassword);
    await page.getByRole('button', { name: 'Set up authenticator app' }).click();

    const totpUriEl = page.getByTestId('customer-mfa-totp-uri');
    await expect(totpUriEl).toBeVisible();
    const totpUri = (await totpUriEl.textContent())?.trim() ?? '';
    expect(totpUri).toContain('otpauth://totp/');

    const totpCode = await generateSafeTotpCode(totpUri);
    await page.getByTestId('customer-mfa-code-input').fill(totpCode);
    await page.getByRole('button', { name: 'Verify and enable 2FA' }).click();

    await expect(page.getByTestId('customer-mfa-status')).toHaveText('Enabled');

    // Regenerate backup recovery codes and capture the first fresh code
    await page.locator('#customer-mfa-regen-password').fill(initialPassword);
    await page.getByTestId('regenerate-backup-codes-btn').click();
    await expect(page.getByTestId('security-success')).toContainText(
      'Generated new backup recovery codes',
    );
    await expect(page.getByTestId('customer-mfa-active-backup-codes')).toBeVisible();
    const freshBackupCode =
      (
        await page
          .getByTestId('customer-mfa-active-backup-codes')
          .locator('code')
          .first()
          .textContent()
      )?.trim() ?? '';
    expect(freshBackupCode.length).toBeGreaterThan(5);

    // 4. Sign out and sign back in using the regenerated backup recovery code
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(initialPassword);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByTestId('login-totp-input')).toBeVisible();
    await page.getByRole('button', { name: 'Use a backup recovery code' }).click();
    await page.getByTestId('login-totp-input').fill(freshBackupCode);
    await page.getByRole('button', { name: 'Verify and sign in' }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId('dashboard-mfa-status')).toHaveText('Enabled');

    // Disable 2FA on /settings/security and verify status returns to Disabled
    await page.getByTestId('account-security-link').click();
    await expect(page).toHaveURL(/\/settings\/security/);
    await page.locator('#customer-mfa-disable-password').fill(initialPassword);
    await page.getByTestId('disable-mfa-btn').click();
    await expect(page.getByTestId('customer-mfa-status')).toHaveText('Disabled');

    // 5. Forgot / Reset Password flow via Mailpit + /reset-password
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByTestId('forgot-password-link').click();
    await expect(page).toHaveURL(/\/forgot-password/);

    await page.getByLabel('Work email').fill(email);
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await expect(page.getByTestId('forgot-password-success')).toBeVisible();

    const resetEmail = await waitForMailpitUrl({
      email,
      pattern: RESET_PASSWORD_URL_RE,
      excludeMessageIds: seenIds,
    });
    await page.goto(resetEmail.url);
    await expect(page).toHaveURL(/\/reset-password\?token=/);

    await page.locator('#reset-new-password').fill(newPassword);
    await page.locator('#reset-confirm-password').fill(newPassword);
    await page.getByRole('button', { name: 'Update password' }).click();
    await expect(page.getByTestId('reset-password-success')).toBeVisible();

    await page.getByRole('link', { name: 'Sign in with your new password' }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(newPassword);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  } finally {
    await context.close();
  }
});
