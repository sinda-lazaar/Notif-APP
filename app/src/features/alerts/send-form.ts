// T42: checks of the send form, before anything is sent.
import type { AlertType, Urgency } from '@/types/contract';

export interface SendFormValues {
  type: AlertType | null;
  body: string;
  recipientIds: string[];
  urgency: Urgency | null;
}

export const BODY_MAX = 2000;

/** Problems per field; empty object when the form can be sent. */
export function sendFormProblems(v: SendFormValues): Partial<Record<keyof SendFormValues, string>> {
  const p: Partial<Record<keyof SendFormValues, string>> = {};
  if (!v.type) p.type = 'Choose a type.';
  if (v.body.trim().length === 0) p.body = 'Write the alert text.';
  else if (v.body.trim().length > BODY_MAX) p.body = `Keep the text under ${BODY_MAX} characters.`;
  if (v.recipientIds.length === 0) p.recipientIds = 'Choose at least one recipient.';
  if (!v.urgency) p.urgency = 'Choose the urgency.';
  return p;
}

/** T43: the urgent option is offered only to a responsible. */
export function urgencyOptions(isResponsible: boolean): Urgency[] {
  return isResponsible ? ['normal', 'important', 'urgent'] : ['normal', 'important'];
}
