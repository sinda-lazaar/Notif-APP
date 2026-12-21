import { StyleSheet, Text, View } from 'react-native';

import {
  type AlertType,
  type ConfirmationStatus,
  STATUS_LABELS,
  TYPE_LABELS,
  type Urgency,
  URGENCY_LABELS,
} from '@/types/contract';

import { colors } from '@/components/ui';

export const urgencyColor: Record<Urgency, string> = {
  normal: colors.normal,
  important: colors.important,
  urgent: colors.urgent,
};

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  return (
    <View style={[styles.badge, { backgroundColor: urgencyColor[urgency] }]}>
      <Text style={styles.badgeText}>{URGENCY_LABELS[urgency]}</Text>
    </View>
  );
}

export function TypeBadge({ type }: { type: AlertType }) {
  return (
    <View style={[styles.badge, styles.typeBadge]}>
      <Text style={[styles.badgeText, { color: colors.text }]}>{TYPE_LABELS[type]}</Text>
    </View>
  );
}

export function StatusText({ status }: { status: ConfirmationStatus }) {
  const color = status === 'not_confirmed' ? colors.urgent : status === 'refused' ? colors.danger : colors.ok;
  return <Text style={[styles.status, { color }]}>{STATUS_LABELS[status]}</Text>;
}

const styles = StyleSheet.create({
  badge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  typeBadge: { backgroundColor: colors.soft },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  status: { fontSize: 14, fontWeight: '700' },
});
