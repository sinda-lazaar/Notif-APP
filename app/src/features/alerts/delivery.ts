/** What send-alert answers. It counts phones: a member can have none or several. */
export interface Delivery {
  recipients: number;
  sent: number;
  failed: number;
  without_token: number;
}

/** What the sender is told after sending. Not ok: no phone got the alert. */
export function deliveryResult(d: Delivery): { ok: boolean; text: string } {
  if (d.recipients === 0) return { ok: true, text: 'Everyone has already answered.' };
  const problems = [
    d.failed > 0 && `${d.failed} phone(s) could not be reached`,
    d.without_token > 0 && `${d.without_token} member(s) without a registered phone`,
  ].filter(Boolean);
  const details = problems.length > 0 ? ` ${problems.join(', ')}.` : '';
  return d.sent > 0
    ? { ok: true, text: `Alert sent to ${d.sent} phone(s).${details}` }
    : { ok: false, text: `The alert was saved but no phone received it.${details}` };
}
