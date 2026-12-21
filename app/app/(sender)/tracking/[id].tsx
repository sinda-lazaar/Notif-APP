import { Stack, useLocalSearchParams } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { StatusText, TypeBadge, UrgencyBadge } from '@/components/alert-badges';
import { ErrorText, Loading, colors } from '@/components/ui';
import { summary } from '@/features/alerts/data/map-sent';
import { useSentAlert } from '@/features/alerts/data/sender-hooks';
import { formatWhen } from '@/lib/format';

// T44: who confirmed and who did not, updated live.
export default function Tracking() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { value: alert, loading, error } = useSentAlert(id);
  if (loading) return <Loading />;
  if (!alert) {
    return (
      <View style={{ padding: 20 }}>
        <Stack.Screen options={{ title: 'Tracking' }} />
        <ErrorText>{error ?? 'This alert does not exist or was not sent by you.'}</ErrorText>
      </View>
    );
  }
  const s = summary(alert);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: 'Tracking' }} />
      <FlatList
        data={alert.recipients}
        keyExtractor={(r) => r.member_id}
        contentContainerStyle={{ padding: 16, gap: 8 }}
        ListHeaderComponent={
          <View style={styles.head}>
            <View style={styles.badges}>
              <UrgencyBadge urgency={alert.urgency} />
              <TypeBadge type={alert.type} />
              <Text style={styles.muted}>{formatWhen(alert.created_at)}</Text>
            </View>
            <Text style={styles.body}>{alert.body}</Text>
            <Text style={styles.count}>
              {s.answered} of {s.total} answered
            </Text>
            {error ? <ErrorText>{error}</ErrorText> : null}
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={[styles.row, item.limit_reached_at && item.status === 'not_confirmed' && styles.limit]}
          >
            <View style={styles.rowTop}>
              <Text style={styles.name}>{item.member_name}</Text>
              <StatusText status={item.status} />
            </View>
            {item.confirmed_at && <Text style={styles.muted}>Answered {formatWhen(item.confirmed_at)}</Text>}
            {item.status === 'refused' && item.refusal_reason && (
              <Text style={styles.reason}>Reason: {item.refusal_reason}</Text>
            )}
            {item.status === 'not_confirmed' && (
              <Text style={styles.muted}>
                Reminders sent: {item.reminders_sent} of {alert.reminder_limit}
              </Text>
            )}
            {item.limit_reached_at && item.status === 'not_confirmed' && (
              <Text style={styles.limitText}>Reminder limit reached: never answered</Text>
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { gap: 8, marginBottom: 8 },
  badges: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  body: { fontSize: 18, color: colors.text },
  count: { fontSize: 16, fontWeight: '700', color: colors.text },
  row: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, gap: 4 },
  limit: { borderColor: colors.urgent, borderWidth: 2, backgroundColor: '#fff7f7' },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  muted: { color: colors.muted, fontSize: 13 },
  reason: { fontSize: 14, color: colors.text },
  limitText: { color: colors.urgent, fontWeight: '700' },
});
