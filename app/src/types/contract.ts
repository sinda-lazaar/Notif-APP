// Types that match docs/DATA_CONTRACT.md (T5). Change the contract first,
// then this file.

export const MEMBER_ROLES = ['member', 'responsible'] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export const ALERT_TYPES = ['meeting', 'task', 'message'] as const;
export type AlertType = (typeof ALERT_TYPES)[number];

export const URGENCIES = ['normal', 'important', 'urgent'] as const;
export type Urgency = (typeof URGENCIES)[number];

export const CONFIRMATION_STATUSES = ['not_confirmed', 'seen', 'yes', 'no', 'done', 'refused'] as const;
export type ConfirmationStatus = (typeof CONFIRMATION_STATUSES)[number];

/** An answer a member can give (everything except "not_confirmed"). */
export type Answer = Exclude<ConfirmationStatus, 'not_confirmed'>;

/**
 * Answers offered per alert type (data contract, open question 4: proposal).
 * "refused" is always offered on top, with a reason.
 */
export const ANSWERS_BY_TYPE: Record<AlertType, Exclude<Answer, 'refused'>[]> = {
  meeting: ['yes', 'no'],
  task: ['seen', 'done'],
  message: ['seen'],
};

export interface Member {
  id: string;
  full_name: string;
  role: MemberRole;
  created_at: string;
}

export interface Alert {
  id: string;
  /** null: the sender's account was deleted. */
  sender_id: string | null;
  type: AlertType;
  urgency: Urgency;
  body: string;
  reminder_limit: number;
  created_at: string;
}

export interface Confirmation {
  alert_id: string;
  member_id: string;
  status: ConfirmationStatus;
  refusal_reason: string | null;
  confirmed_at: string | null;
  reminders_sent: number;
  last_sent_at: string | null;
  limit_reached_at: string | null;
}

export interface DeviceToken {
  token: string;
  member_id: string;
  platform: 'android' | 'ios';
  updated_at: string;
}

/** What a member sees in their alert list: the alert, its sender and their own answer. */
export interface ReceivedAlert extends Alert {
  sender_name: string;
  my_status: ConfirmationStatus;
  my_refusal_reason: string | null;
  my_confirmed_at: string | null;
}

/** One line of the sender's tracking screen (T44). */
export interface RecipientStatus extends Confirmation {
  member_name: string;
}

/** A sent alert with its recipients' answers (T44). */
export interface SentAlert extends Alert {
  recipients: RecipientStatus[];
}

export const STATUS_LABELS: Record<ConfirmationStatus, string> = {
  not_confirmed: 'Not confirmed',
  seen: 'Seen',
  yes: 'Yes',
  no: 'No',
  done: 'Done',
  refused: 'Refused',
};

export const TYPE_LABELS: Record<AlertType, string> = {
  meeting: 'Meeting',
  task: 'Task',
  message: 'Message',
};

export const URGENCY_LABELS: Record<Urgency, string> = {
  normal: 'Normal',
  important: 'Important',
  urgent: 'Urgent',
};
