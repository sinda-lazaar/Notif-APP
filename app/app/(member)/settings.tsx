import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Icon, type IconName } from '@/components/icon';
import { Button, Card, IconDisc, Tap, colors, type } from '@/components/ui';
import { data } from '@/features/alerts/data';
import { usePhoneSetupStatus } from '@/features/notifications/use-phone-setup-status';
import { useSession } from '@/features/auth/session';

// T51: the member checks their account and their phone setup.
export default function Settings() {
  const router = useRouter();
  const { member, signOut } = useSession();
  const [phone] = usePhoneSetupStatus();
  const notificationsAllowed = phone?.notificationsAllowed ?? null;
  const [busy, setBusy] = useState(false);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Settings' }} />

      <View style={styles.me}>
        <Avatar name={member?.full_name ?? ''} size={96} />
        <View style={{ alignItems: 'center' }}>
          <Text style={[type.title, { textAlign: 'center' }]}>{member?.full_name ?? '-'}</Text>
          <Text style={type.body}>{member?.role === 'responsible' ? 'Responsible' : 'Member'}</Text>
        </View>
      </View>

      <Card style={styles.group}>
        <View style={styles.row}>
          <IconDisc
            name={notificationsAllowed === false ? 'bellOff' : 'bell'}
            color={notificationsAllowed === false ? colors.danger : notificationsAllowed ? colors.ok : colors.muted}
            fill={notificationsAllowed === false ? colors.dangerSoft : notificationsAllowed ? colors.okSoft : colors.soft}
          />
          <View style={{ flex: 1 }}>
            <Text style={type.strong}>Notifications on this phone</Text>
            <Text
              style={[
                type.meta,
                notificationsAllowed !== null && { color: notificationsAllowed ? colors.ok : colors.danger },
              ]}
            >
              {notificationsAllowed === null
                ? 'Unknown'
                : notificationsAllowed
                  ? 'Allowed'
                  : 'Not allowed: you will not receive alerts'}
            </Text>
          </View>
        </View>
        <LinkRow icon="phone" title="Set up this phone" onPress={() => router.push('/phone-setup')} />
      </Card>

      {__DEV__ && (
        <Card style={styles.group}>
          <LinkRow
            icon="code"
            title="Developer tools"
            detail={`Development build, data: ${data.kind === 'fake' ? 'fake data' : 'Supabase'}`}
            onPress={() => router.push('/dev-tools')}
          />
        </Card>
      )}

      <Button
        title="Log out"
        icon="logout"
        kind="danger"
        busy={busy}
        onPress={async () => {
          setBusy(true);
          try {
            await signOut();
          } finally {
            setBusy(false);
          }
        }}
      />
    </ScrollView>
  );
}

function LinkRow(props: { icon: IconName; title: string; detail?: string; onPress: () => void }) {
  return (
    <Tap accessibilityRole="button" onPress={props.onPress} style={styles.row}>
      <IconDisc name={props.icon} color={colors.primary} fill={colors.primarySoft} />
      <View style={{ flex: 1 }}>
        <Text style={type.strong}>{props.title}</Text>
        {props.detail && <Text style={type.meta}>{props.detail}</Text>}
      </View>
      <Icon name="chevron" color={colors.muted} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, gap: 16 },
  me: { alignItems: 'center', gap: 16, paddingTop: 8, paddingBottom: 16 },
  group: { paddingHorizontal: 16, paddingVertical: 8, gap: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, paddingVertical: 8 },
});
