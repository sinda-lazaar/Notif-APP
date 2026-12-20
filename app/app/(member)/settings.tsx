import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, colors } from '@/components/ui';
import { data } from '@/features/alerts/data';
import { getPhoneSetupStatus } from '@/features/notifications/phone-setup';
import { useSession } from '@/features/auth/session';

// T51: the member checks their account and their phone setup.
export default function Settings() {
  const { member, signOut } = useSession();
  const [notificationsAllowed, setNotificationsAllowed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getPhoneSetupStatus()
        .then((s) => setNotificationsAllowed(s.notificationsAllowed))
        .catch(() => setNotificationsAllowed(null));
    }, []),
  );

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Settings' }} />

      <View style={styles.card}>
        <Text style={styles.label}>Name</Text>
        <Text style={styles.value}>{member?.full_name ?? '-'}</Text>
        <Text style={styles.label}>Role</Text>
        <Text style={styles.value}>{member?.role === 'responsible' ? 'Responsible' : 'Member'}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Notifications on this phone</Text>
        <Text
          style={[
            styles.value,
            {
              color:
                notificationsAllowed === false
                  ? colors.danger
                  : notificationsAllowed
                    ? colors.ok
                    : colors.muted,
            },
          ]}
        >
          {notificationsAllowed === null
            ? 'Unknown'
            : notificationsAllowed
              ? 'Allowed'
              : 'Not allowed: you will not receive alerts'}
        </Text>
        <Button title="Set up this phone" kind="secondary" onPress={() => router.push('/phone-setup')} />
      </View>

      {__DEV__ && (
        <View style={styles.card}>
          <Text style={styles.label}>Development build</Text>
          <Text style={styles.value}>Data: {data.kind === 'fake' ? 'fake data' : 'Supabase'}</Text>
          <Button title="Developer tools" kind="secondary" onPress={() => router.push('/dev-tools')} />
        </View>
      )}

      <Button
        title="Log out"
        kind="danger"
        busy={busy}
        onPress={async () => {
          setBusy(true);
          await signOut();
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14, backgroundColor: colors.bg },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, gap: 6 },
  label: { fontSize: 13, color: colors.muted, fontWeight: '600' },
  value: { fontSize: 17, color: colors.text, marginBottom: 4 },
});
