// Turns Supabase Auth errors into short messages for people.
// Never includes the password or the email that was typed.

export function loginErrorMessage(error: { message?: string; status?: number } | null | undefined): string {
  const msg = (error?.message ?? '').toLowerCase();
  if (msg.includes('invalid login credentials')) return 'Wrong email or password.';
  if (msg.includes('email not confirmed')) return 'Confirm your email first: open the link we sent you.';
  if (msg.includes('network') || msg.includes('fetch'))
    return 'No connection. Check your internet and try again.';
  if (error?.status === 429) return 'Too many tries. Wait a minute and try again.';
  return 'Login failed. Try again.';
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
