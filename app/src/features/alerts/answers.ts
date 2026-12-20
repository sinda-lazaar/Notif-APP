import { ANSWERS_BY_TYPE, type AlertType, type Answer, STATUS_LABELS } from '@/types/contract';

/** The answer buttons for an alert type, refusal excluded (T40). */
export function answerButtons(type: AlertType): { answer: Exclude<Answer, 'refused'>; label: string }[] {
  return ANSWERS_BY_TYPE[type].map((answer) => ({ answer, label: STATUS_LABELS[answer] }));
}
