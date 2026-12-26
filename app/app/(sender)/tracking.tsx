import { Stack, useRouter } from 'expo-router';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { UrgencyBadge } from '@/components/alert-badges';
import { RollRing } from '@/components/roll-call';
import { Empty, ErrorText, Loading, Tap, colors, shadow, type } from '@/components/ui';
import { summary } from '@/features/alerts/data/map-sent';
import { useSentAlerts } from '@/features/alerts/data/sender-hooks';
import { formatWhen } from '@/lib/format';
import { TYPE_LABELS } from '@/types/contract';

// T44: the alerts I sent, with how many answered.
export default function SentAlerts() {
  const router = useRouter();
  const { value, loading, error, reload } = useSentAlerts();
  if (loading) return <Loading />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: 'Sent alerts' }} />
      <FlatList
        data={value ?? []}
        keyExtractor={(a) => a.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />}
        ListHeaderComponent={error ? <ErrorText>{error}</ErrorText> : undefined}
        ListEmptyComponent={<Empty icon="sent">You have not sent any alert yet.</Empty>}
        renderItem={({ item }) => {
          const s = summary(item);
          return (
            <Tap
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/tracking/[id]', params: { id: item.id } })}
              style={styles.card}
            >
              <View style={styles.top}>
                <Text style={[type.meta, { flex: 1 }]}>
                  {TYPE_LABELS[item.type]}, {formatWhen(item.created_at)}
                </Text>
                <UrgencyBadge urgency={item.urgency} />
              </View>
              <View style={styles.main}>
                <RollRing recipients={item.recipients} size={88}>
                  <Text style={[type.strong, styles.figures]} allowFontScaling={false} importantForAccessibility="no">
                    {s.answered}/{s.total}
                  </Text>
                </RollRing>
                <View style={styles.words}>
                  <Text style={[type.strong, { fontSize: 17 }]} numberOfLines={3}>
                    {item.body}
                  </Text>
                  <Text style={type.meta}>
                    {s.answered}/{s.total} answered
                    {s.refused ? `, ${s.refused} refused` : ''}
                    {s.limitReached ? `, ${s.limitReached} never answered` : ''}
                  </Text>
                </View>
              </View>
            </Tap>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingTop: 8, paddingBottom: 48, gap: 12 },
  card: { backgroundColor: colors.card, borderRadius: 24, padding: 16, gap: 12, ...shadow },
  top: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  main: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  words: { flex: 1, gap: 4 },
  figures: { fontVariant: ['tabular-nums'] },
});
