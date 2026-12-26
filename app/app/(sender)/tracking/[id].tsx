import { Stack, useLocalSearchParams } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { StatusText, UrgencyBadge } from '@/components/alert-badges';
import { Avatar } from '@/components/avatar';
import { RollLegend, RollRing } from '@/components/roll-call';
import { Card, ErrorText, Loading, colors, type } from '@/components/ui';
import { summary } from '@/features/alerts/data/map-sent';
import { useSentAlert } from '@/features/alerts/data/sender-hooks';
import { formatWhen } from '@/lib/format';
import { TYPE_LABELS } from '@/types/contract';

// T44: who confirmed and who did not, updated live.
export default function Tracking() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { value: alert, loading, error } = useSentAlert(id);
  if (loading) return <Loading />;
  if (!alert) {
    return (
      <View style={styles.list}>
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
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.head}>
            <Card>
              <View style={styles.badges}>
                <Text style={[type.meta, { flex: 1 }]}>
                  {TYPE_LABELS[alert.type]}, {formatWhen(alert.created_at)}
                </Text>
                <UrgencyBadge urgency={alert.urgency} />
              </View>
              <Text style={type.heading}>{alert.body}</Text>
            </Card>
            <View style={styles.hero}>
              <RollRing recipients={alert.recipients} size={232}>
                <View accessible accessibilityLabel={`${s.answered} of ${s.total} answered`} style={{ alignItems: 'center' }}>
                  <Text style={styles.figure} allowFontScaling={false}>
                    {s.answered}
                  </Text>
                  <Text style={type.body}>of {s.total} answered</Text>
                </View>
              </RollRing>
              <RollLegend recipients={alert.recipients} />
            </View>
            {error ? <ErrorText>{error}</ErrorText> : null}
          </View>
        }
        ItemSeparatorComponent={Divider}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Avatar name={item.member_name} status={item.status === 'not_confirmed' ? undefined : item.status} />
            <View style={styles.words}>
              <View style={styles.rowTop}>
                <Text style={[type.strong, { flex: 1 }]}>{item.member_name}</Text>
                <StatusText status={item.status} />
              </View>
              {item.confirmed_at && <Text style={type.meta}>Answered {formatWhen(item.confirmed_at)}</Text>}
              {item.status === 'refused' && item.refusal_reason && (
                <Text style={[type.meta, { color: colors.text }]}>Reason: {item.refusal_reason}</Text>
              )}
              {item.status === 'not_confirmed' && (
                <Text style={type.meta}>
                  Reminders sent: {item.reminders_sent} of {alert.reminder_limit}
                </Text>
              )}
              {item.limit_reached_at && item.status === 'not_confirmed' && (
                <Text style={[type.label, { color: colors.important }]}>Reminder limit reached: never answered</Text>
              )}
            </View>
          </View>
        )}
      />
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingTop: 8, paddingBottom: 48 },
  head: { gap: 24, marginBottom: 16 },
  badges: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  hero: { alignItems: 'center', gap: 24, paddingVertical: 8 },
  figure: { ...StyleSheet.flatten(type.display), fontSize: 80, lineHeight: 88, letterSpacing: -2, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: 16, paddingVertical: 12, paddingHorizontal: 4 },
  words: { flex: 1 },
  rowTop: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  divider: { height: 1, backgroundColor: colors.border, marginLeft: 68 },
});
