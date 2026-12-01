export function extractTotpSecret(totpURI: string): string | null {
  try {
    const parsed = new URL(totpURI);
    return parsed.searchParams.get('secret');
  } catch {
    return null;
  }
}

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  access_denied: 'Google sign-in was cancelled before completion.',
  account_not_linked:
    'An account with this email already exists and must verify its email before linking Google.',
  EMAIL_NOT_FOUND: 'Google did not provide an email address for this account.',
  EMAIL_DOES_NOT_MATCH:
    'The Google account email does not match your signed-in Qrew email address.',
  ACCOUNT_ALREADY_LINKED_TO_DIFFERENT_USER:
    'This Google account is already linked to another Qrew user.',
  UNABLE_TO_LINK_ACCOUNT: 'Unable to link this Google account. Please sign in and try again.',
  state_not_found: 'Your OAuth sign-in session expired. Please try again.',
  invalid_callback_request: 'Invalid OAuth callback request. Please try again.',
};

export function formatOAuthError(
  errorCode: string | null | undefined,
  errorDescription?: string | null,
): string | null {
  if (!errorCode) {
    return null;
  }

  return (
    OAUTH_ERROR_MESSAGES[errorCode] ??
    errorDescription ??
    `Authentication could not be completed (${errorCode}).`
  );
}

export function formatAuthErrorMessage(
  error:
    | {
        readonly code?: string;
        readonly message?: string;
        readonly status?: number;
      }
    | null
    | undefined,
  fallback: string,
): string {
  if (!error) {
    return fallback;
  }

  if (error.status === 429) {
    return 'Too many requests. Please wait a moment and try again.';
  }

  return error.message ?? fallback;
}
