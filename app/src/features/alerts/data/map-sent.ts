// T44: turns alerts with their confirmations into SentAlert, and sums them up.
import type { ConfirmationStatus, RecipientStatus, SentAlert } from '@/types/contract';

export const SENT_SELECT =
  'id, sender_id, type, urgency, body, reminder_limit, created_at, ' +
  'confirmations(alert_id, member_id, status, refusal_reason, confirmed_at, reminders_sent, ' +
  'last_sent_at, limit_reached_at, member:members(full_name))';

type Row = Omit<SentAlert, 'recipients'> & {
  confirmations: (Omit<RecipientStatus, 'member_name'> & { member: { full_name: string } | null })[];
};

const ORDER: Record<ConfirmationStatus, number> = {
  not_confirmed: 0,
  refused: 1,
  no: 2,
  seen: 3,
  yes: 4,
  done: 5,
};

export function toSent(rows: Row[]): SentAlert[] {
  return rows
    .map(({ confirmations, ...alert }) => ({
      ...alert,
      recipients: confirmations
        .map(({ member, ...c }) => ({ ...c, member_name: member?.full_name ?? 'Unknown' }))
        // Who still needs attention first: limit reached, not confirmed, refused…
        .sort(
          (a, b) =>
            (b.limit_reached_at ? 1 : 0) - (a.limit_reached_at ? 1 : 0) ||
            ORDER[a.status] - ORDER[b.status] ||
            a.member_name.localeCompare(b.member_name),
        ),
    }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function summary(alert: SentAlert): {
  answered: number;
  total: number;
  refused: number;
  limitReached: number;
} {
  const r = alert.recipients;
  return {
    answered: r.filter((x) => x.status !== 'not_confirmed').length,
    total: r.length,
    refused: r.filter((x) => x.status === 'refused').length,
    limitReached: r.filter((x) => x.status === 'not_confirmed' && x.limit_reached_at).length,
  };
}
