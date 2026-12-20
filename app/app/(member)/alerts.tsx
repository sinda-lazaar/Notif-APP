import { Stack, router } from 'expo-router';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { StatusText, TypeBadge, UrgencyBadge } from '@/components/alert-badges';
import { Button, ErrorText, Loading, colors } from '@/components/ui';
import { useMyAlerts } from '@/features/alerts/data/hooks';
import { formatWhen } from '@/lib/format';
import { isResponsible } from '@/features/auth/roles';
import { useSession } from '@/features/auth/session';
import type { ReceivedAlert } from '@/types/contract';

// T39: the member's alerts, newest first, updated live.
export default function MyAlerts() {
  const { member } = useSession();
  const { value, loading, error, reload } = useMyAlerts();
  const pending = value?.filter((a) => a.my_status === 'not_confirmed').length ?? 0;

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: pending > 0 ? `My alerts (${pending} to answer)` : 'My alerts',
          headerRight: () => (
            <Pressable accessibilityRole="button" onPress={() => router.push('/settings')} hitSlop={12}>
              <Text style={styles.headerLink}>Settings</Text>
            </Pressable>
          ),
        }}
      />
      {isResponsible(member) && (
        <View style={styles.senderBar}>
          <View style={{ flex: 1 }}>
            <Button title="Send an alert" onPress={() => router.push('/send')} />
          </View>
        </View>
      )}
      {loading ? (
        <Loading />
      ) : (
        <FlatList
          data={value ?? []}
          keyExtractor={(a) => a.id}
          renderItem={({ item }) => <AlertRow alert={item} />}
          refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />}
          contentContainerStyle={value?.length ? styles.list : styles.emptyBox}
          ListHeaderComponent={error ? <ErrorText>{error}</ErrorText> : undefined}
          ListEmptyComponent={
            error ? undefined : (
              <Text style={styles.empty}>No alerts yet. New alerts appear here on their own.</Text>
            )
          }
        />
      )}
    </View>
  );
}

function AlertRow({ alert }: { alert: ReceivedAlert }) {
  const pending = alert.my_status === 'not_confirmed';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${alert.urgency} ${alert.type} from ${alert.sender_name}${pending ? ', not answered' : ''}`}
      onPress={() => router.push({ pathname: '/confirm', params: { id: alert.id } })}
      style={({ pressed }) => [styles.row, pending && styles.rowPending, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.rowTop}>
        <UrgencyBadge urgency={alert.urgency} />
        <TypeBadge type={alert.type} />
        <Text style={styles.when}>{formatWhen(alert.created_at)}</Text>
      </View>
      <Text style={[styles.body, pending && { fontWeight: '700' }]} numberOfLines={2}>
        {alert.body}
      </Text>
      <View style={styles.rowBottom}>
        <Text style={styles.sender}>From {alert.sender_name}</Text>
        <StatusText status={alert.my_status} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  headerLink: { color: colors.primary, fontSize: 16, fontWeight: '600' },
  senderBar: { flexDirection: 'row', gap: 10, padding: 12, paddingBottom: 0 },
  list: { padding: 12, gap: 10 },
  emptyBox: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 16 },
  row: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    gap: 8,
    backgroundColor: '#fff',
  },
  rowPending: { borderColor: colors.urgent, borderWidth: 2, backgroundColor: '#fff7f7' },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  when: { marginLeft: 'auto', color: colors.muted, fontSize: 13 },
  body: { fontSize: 16, color: colors.text },
  rowBottom: { flexDirection: 'row', justifyContent: 'space-between' },
  sender: { color: colors.muted, fontSize: 14 },
});
