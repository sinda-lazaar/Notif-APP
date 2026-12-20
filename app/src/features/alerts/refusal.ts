export const REFUSAL_MAX = 500;

/** null when the reason can be sent, otherwise what is wrong (T41). */
export function refusalProblem(reason: string): string | null {
  const r = reason.trim();
  if (r.length === 0) return 'Say why you refuse. The sender will read it.';
  if (r.length > REFUSAL_MAX) return `Keep the reason under ${REFUSAL_MAX} characters.`;
  return null;
}
