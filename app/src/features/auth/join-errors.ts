// Messages for the join_with_code database function (T20) and sign-up errors.

export function joinErrorMessage(error: { message?: string } | null | undefined): string {
  const msg = (error?.message ?? '').toLowerCase();
  if (msg.includes('invalid_code')) return 'This invitation code is not valid. Check it and try again.';
  if (msg.includes('code_already_used'))
    return 'This invitation code was already used. Ask a responsible for a new one.';
  if (msg.includes('code_expired'))
    return 'This invitation code has expired. Ask a responsible for a new one.';
  if (msg.includes('password') && msg.includes('characters')) return 'The password is too short.';
  if (msg.includes('network') || msg.includes('fetch'))
    return 'No connection. Check your internet and try again.';
  return 'Joining failed. Try again.';
}
