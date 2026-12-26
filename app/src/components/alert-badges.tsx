import { StyleSheet, Text, View } from 'react-native';

import {
  type AlertType,
  type ConfirmationStatus,
  STATUS_LABELS,
  type Urgency,
  URGENCY_LABELS,
} from '@/types/contract';

import { Icon, type IconName } from '@/components/icon';
import { colors, type } from '@/components/ui';

export const urgencyColor: Record<Urgency, string> = {
  normal: colors.normal,
  important: colors.important,
  urgent: colors.urgent,
};

export const urgencyIcon: Record<Urgency, IconName> = {
  normal: 'bell',
  important: 'important',
  urgent: 'alarm',
};

export const typeIcon: Record<AlertType, IconName> = {
  meeting: 'meeting',
  task: 'task',
  message: 'message',
};

const urgencyFill: Record<Urgency, string> = {
  normal: colors.soft,
  important: colors.importantSoft,
  urgent: colors.urgent,
};

/** Only "urgent" is a solid label, so it stands out in a list. */
export function UrgencyBadge({ urgency, inverse }: { urgency: Urgency; inverse?: boolean }) {
  const color = inverse || urgency !== 'urgent' ? urgencyColor[urgency] : '#fff';
  return (
    <View style={[styles.badge, { backgroundColor: inverse ? '#fff' : urgencyFill[urgency] }]}>
      <Icon name={urgencyIcon[urgency]} size={16} color={color} />
      <Text style={[type.label, { color }]}>{URGENCY_LABELS[urgency]}</Text>
    </View>
  );
}

export function statusLook(status: ConfirmationStatus): { color: string; icon: IconName } {
  if (status === 'not_confirmed') return { color: colors.muted, icon: 'waiting' };
  if (status === 'refused') return { color: colors.danger, icon: 'close' };
  if (status === 'no') return { color: colors.secondary, icon: 'minus' };
  return { color: colors.ok, icon: 'check' };
}

export function StatusText({ status, color }: { status: ConfirmationStatus; color?: string }) {
  const look = statusLook(status);
  return (
    <View style={styles.status}>
      <Icon name={look.icon} size={16} color={color ?? look.color} />
      <Text style={[type.label, { color: color ?? look.color }]}>{STATUS_LABELS[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 14, paddingLeft: 8, paddingRight: 12, minHeight: 28 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
