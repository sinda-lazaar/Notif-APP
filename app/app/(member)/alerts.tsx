import { Stack, useRouter } from 'expo-router';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StatusText, UrgencyBadge, urgencyColor } from '@/components/alert-badges';
import { Avatar } from '@/components/avatar';
import { Icon } from '@/components/icon';
import { Button, Empty, ErrorText, Loading, Tap, colors, shadow, type } from '@/components/ui';
import { useMyAlerts } from '@/features/alerts/data/hooks';
import { formatWhen } from '@/lib/format';
import { isResponsible } from '@/features/auth/roles';
import { useSession } from '@/features/auth/session';
import { type ReceivedAlert, TYPE_LABELS } from '@/types/contract';

// T39: the member's alerts, newest first, updated live.
export default function MyAlerts() {
  const router = useRouter();
  const { member } = useSession();
  const { value, loading, error, reload } = useMyAlerts();
  const insets = useSafeAreaInsets();
  const pending = value?.filter((a) => a.my_status === 'not_confirmed').length ?? 0;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={type.display} accessibilityRole="header">
            My alerts
          </Text>
          {pending > 0 && <Text style={[type.strong, { color: colors.primary }]}>{pending} to answer</Text>}
        </View>
        <Tap accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings')} style={styles.gear}>
          <Icon name="settings" color={colors.text} />
        </Tap>
      </View>
      {loading ? (
        <Loading />
      ) : (
        <FlatList
          data={value ?? []}
          keyExtractor={(a) => a.id}
          renderItem={({ item }) => <AlertRow alert={item} />}
          refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />}
          contentContainerStyle={[styles.list, !value?.length && styles.emptyBox]}
          ListHeaderComponent={error ? <ErrorText>{error}</ErrorText> : undefined}
          ListEmptyComponent={
            error ? undefined : (
              <Empty icon="inbox">No alerts yet. New alerts appear here on their own.</Empty>
            )
          }
        />
      )}
      {isResponsible(member) && (
        <View style={[styles.dock, { paddingBottom: insets.bottom + 12 }]}>
          <View style={{ flex: 1 }}>
            <Button title="Send an alert" icon="send" onPress={() => router.push('/send')} />
          </View>
          <Button title="Sent" icon="sent" kind="secondary" onPress={() => router.push('/tracking')} />
        </View>
      )}
    </View>
  );
}

// An alert that waits for an answer is a full card, solid red if urgent. Once answered, it is a quiet row.
function AlertRow({ alert }: { alert: ReceivedAlert }) {
  const router = useRouter();
  const pending = alert.my_status === 'not_confirmed';
  const red = pending && alert.urgency === 'urgent';
  const dim = red ? '#ffe1de' : colors.muted;
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={`${alert.urgency} ${alert.type} from ${alert.sender_name}${pending ? ', not answered' : ''}`}
      onPress={() => router.push({ pathname: '/confirm', params: { id: alert.id } })}
      style={pending ? [styles.card, red && { backgroundColor: colors.urgent }] : styles.row}
    >
      <View style={styles.top}>
        <Avatar
          name={alert.sender_name}
          ring={pending ? (red ? '#fff' : urgencyColor[alert.urgency]) : undefined}
          status={pending ? undefined : alert.my_status}
        />
        <View style={styles.who}>
          <Text style={[type.strong, red && styles.white]}>
            {alert.sender_name}
          </Text>
          <Text style={[type.meta, { color: dim }]}>
            {TYPE_LABELS[alert.type]}, {formatWhen(alert.created_at)}
          </Text>
        </View>
        {(pending || alert.urgency !== 'normal') && <UrgencyBadge urgency={alert.urgency} inverse={red} />}
      </View>
      <Text style={pending ? [styles.body, red && styles.white] : [type.body, styles.under]} numberOfLines={pending ? 4 : 2}>
        {alert.body}
      </Text>
      {pending ? (
        <View style={styles.bottom}>
          <StatusText status={alert.my_status} color={dim} />
          <Icon name="chevron" color={red ? '#fff' : colors.primary} />
        </View>
      ) : (
        <View style={styles.under}>
          <StatusText status={alert.my_status} />
        </View>
      )}
    </Tap>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 16, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  gear: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft },
  list: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32, gap: 12 },
  emptyBox: { flexGrow: 1, justifyContent: 'center' },
  card: { borderRadius: 24, padding: 16, gap: 16, backgroundColor: colors.card, ...shadow },
  row: { paddingHorizontal: 16, paddingVertical: 12, gap: 4 },
  // With large text the urgency goes under the name, instead of cutting it.
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 8 },
  who: { flex: 1, minWidth: 108 },
  body: { ...StyleSheet.flatten(type.heading), fontSize: 20, lineHeight: 28 },
  white: { color: '#fff' },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  // Under the name: the width of the avatar and its gap.
  under: { marginLeft: 60 },
  dock: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    boxShadow: '0 -8px 24px rgba(16,18,28,0.06)',
  },
});
