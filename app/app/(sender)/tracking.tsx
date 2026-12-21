import { Stack, router } from 'expo-router';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { TypeBadge, UrgencyBadge } from '@/components/alert-badges';
import { ErrorText, Loading, colors } from '@/components/ui';
import { summary } from '@/features/alerts/data/map-sent';
import { useSentAlerts } from '@/features/alerts/data/sender-hooks';
import { formatWhen } from '@/lib/format';

// T44: the alerts I sent, with how many answered.
export default function SentAlerts() {
  const { value, loading, error, reload } = useSentAlerts();
  if (loading) return <Loading />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: 'Sent alerts' }} />
      <FlatList
        data={value ?? []}
        keyExtractor={(a) => a.id}
        contentContainerStyle={{ padding: 12, gap: 10 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />}
        ListHeaderComponent={error ? <ErrorText>{error}</ErrorText> : undefined}
        ListEmptyComponent={<Text style={styles.empty}>You have not sent any alert yet.</Text>}
        renderItem={({ item }) => {
          const s = summary(item);
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/tracking/[id]', params: { id: item.id } })}
              style={styles.row}
            >
              <View style={styles.top}>
                <UrgencyBadge urgency={item.urgency} />
                <TypeBadge type={item.type} />
                <Text style={styles.when}>{formatWhen(item.created_at)}</Text>
              </View>
              <Text style={styles.body} numberOfLines={2}>
                {item.body}
              </Text>
              <Text style={styles.count}>
                {s.answered}/{s.total} answered
                {s.refused ? ` · ${s.refused} refused` : ''}
                {s.limitReached ? ` · ${s.limitReached} never answered` : ''}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, gap: 8 },
  top: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  when: { marginLeft: 'auto', color: colors.muted, fontSize: 13 },
  body: { fontSize: 16, color: colors.text },
  count: { fontSize: 14, fontWeight: '600', color: colors.text },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40, fontSize: 16 },
});
