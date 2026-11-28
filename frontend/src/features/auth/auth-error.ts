/** Useful messages shared by sign-in and account creation. */
export function authErrorMessage(error: unknown): string {
  const details = error as { name?: unknown; message?: unknown; code?: unknown } | null;
  const message = typeof details?.message === 'string' ? details.message : '';
  if (
    details?.name === 'AuthRetryableFetchError' ||
    /failed to fetch|fetch failed|networkerror|network request failed|load failed/i.test(message)
  ) {
    return 'We could not reach the sign-in service. Check your connection and try again. If this continues, contact your administrator.';
  }
  if (message === 'Invalid API key') {
    return 'Account access is not configured correctly. Please contact your administrator.';
  }
  if (details?.code === 'signup_disabled' || /signups? (?:are |is )?not allowed|signups? (?:are |is )?disabled/i.test(message)) {
    return 'Account creation is currently unavailable. Ask an administrator to enable registration.';
  }
  if (message === 'Invalid login credentials') {
    return 'That email and password do not match. Check both and try again, or use “Forgot your password?” below to set a new one.';
  }
  return message || 'Something went wrong. Please try again.';
}
