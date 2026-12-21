// Fake members, alerts and confirmations for building screens before the
// database is ready (T35). Never used in a real-use build: see ./index.ts.

import type { Answer, Member, ReceivedAlert } from '@/types/contract';

import type { DataSource } from '@/features/alerts/data/source';

export const FAKE_MEMBERS: Member[] = [
  { id: 'm-resp', full_name: 'Rania Responsible', role: 'responsible', created_at: '2026-12-01T09:00:00Z' },
  { id: 'm-me', full_name: 'Test Member', role: 'member', created_at: '2026-12-02T09:00:00Z' },
  { id: 'm-other', full_name: 'Other Member', role: 'member', created_at: '2026-12-03T09:00:00Z' },
];

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

function initialAlerts(): ReceivedAlert[] {
  const base = { sender_id: 'm-resp', sender_name: 'Rania Responsible', reminder_limit: 3 };
  return [
    {
      ...base,
      id: 'a-urgent',
      type: 'message',
      urgency: 'urgent',
      body: 'Everyone to the main hall now, please.',
      created_at: minutesAgo(3),
      my_status: 'not_confirmed',
      my_refusal_reason: null,
      my_confirmed_at: null,
    },
    {
      ...base,
      id: 'a-meeting',
      type: 'meeting',
      urgency: 'important',
      body: 'Team meeting tomorrow at 18:00. Can you come?',
      created_at: minutesAgo(60),
      my_status: 'not_confirmed',
      my_refusal_reason: null,
      my_confirmed_at: null,
    },
    {
      ...base,
      id: 'a-task',
      type: 'task',
      urgency: 'normal',
      body: "Please send the photos of Saturday's event.",
      created_at: minutesAgo(60 * 26),
      my_status: 'done',
      my_refusal_reason: null,
      my_confirmed_at: minutesAgo(60 * 25),
    },
    {
      ...base,
      id: 'a-refused',
      type: 'task',
      urgency: 'normal',
      body: 'Can you prepare the room on Friday?',
      created_at: minutesAgo(60 * 50),
      my_status: 'refused',
      my_refusal_reason: 'I am travelling on Friday.',
      my_confirmed_at: minutesAgo(60 * 49),
    },
  ];
}

export function createFakeSource(): DataSource {
  let alerts = initialAlerts();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());
  const delay = <T>(value: T) => new Promise<T>((r) => setTimeout(() => r(value), 150));

  return {
    kind: 'fake',
    getMe: () => delay(FAKE_MEMBERS[1]),
    listMembers: () => delay(FAKE_MEMBERS),
    listMyAlerts: () => delay([...alerts].sort((a, b) => b.created_at.localeCompare(a.created_at))),
    getMyAlert: (id) => delay(alerts.find((a) => a.id === id) ?? null),
    async answer(alertId: string, answer: Answer, refusalReason?: string) {
      if (answer === 'refused' && !refusalReason?.trim()) throw new Error('A refusal needs a reason.');
      alerts = alerts.map((a) =>
        a.id === alertId
          ? {
              ...a,
              my_status: answer,
              my_refusal_reason: answer === 'refused' ? refusalReason!.trim() : null,
              my_confirmed_at: new Date().toISOString(),
            }
          : a,
      );
      await delay(null);
      notify();
    },
    subscribeMyAlerts(onChange) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
}
