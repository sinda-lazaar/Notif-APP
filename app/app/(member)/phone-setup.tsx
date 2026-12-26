import { Stack, useRouter } from 'expo-router';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Button, Card, colors, type } from '@/components/ui';
import {
  askNotifications,
  markPhoneSetupDone,
  openBatterySettings,
  openBrandSettings,
  openFullScreenSettings,
  openNotificationSettings,
} from '@/features/notifications/phone-setup';
import { usePhoneSetupStatus } from '@/features/notifications/use-phone-setup-status';

// T50: set up the phone so alerts are not blocked. Shown once at first start,
// and can be reopened from Settings.
export default function PhoneSetup() {
  const router = useRouter();
  const [status, refresh] = usePhoneSetupStatus();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Set up this phone' }} />
      <Text style={[type.body, styles.aside]}>
        Urgent alerts ring like an alarm, even when the phone is locked. For that, the app needs these
        settings.
      </Text>

      <Step
        title="1. Notifications"
        ok={status?.notificationsAllowed}
        why="Without it, you get no alert at all."
        actions={[
          {
            title: 'Allow notifications',
            run: async () => {
              await askNotifications();
              refresh();
            },
          },
          ...(status && !status.notificationsAllowed
            ? [{ title: 'Open notification settings', run: openNotificationSettings }]
            : []),
        ]}
      />

      {Platform.OS === 'android' && (
        <>
          <Step
            title="2. Full-screen alerts"
            why="Without it, an urgent alert rings but does not appear over the lock screen (Android 14 and later)."
            actions={[{ title: 'Open full-screen alert setting', run: openFullScreenSettings }]}
          />
          <Step
            title="3. Battery saver"
            ok={status ? !status.batteryRestricted : undefined}
            why="With battery saving on, alerts can arrive late or not at all when the phone sleeps."
            actions={[
              {
                title: 'Turn off battery saving for Alert App',
                run: async () => {
                  await openBatterySettings();
                },
              },
            ]}
          />
          {status?.brandSettingsAvailable && (
            <Step
              title={`4. ${status.manufacturer ?? 'Brand'} settings`}
              why={status.tip}
              actions={[{ title: 'Open brand settings', run: openBrandSettings }]}
            />
          )}
        </>
      )}

      <Button
        title="Done"
        onPress={async () => {
          await markPhoneSetupDone();
          if (router.canGoBack()) router.back();
          else router.replace('/alerts');
        }}
      />
      {status && !status.notificationsAllowed && (
        <Text style={[type.label, styles.aside, { color: colors.danger }]}>
          Notifications are off: you will not receive alerts. You can fix it later in Settings, “Set up this
          phone”.
        </Text>
      )}
    </ScrollView>
  );
}

function Step(props: {
  title: string;
  why: string;
  ok?: boolean;
  actions: { title: string; run: () => Promise<unknown> | void }[];
}) {
  return (
    <Card>
      <View style={styles.stepHead}>
        <Text style={[type.heading, { flex: 1 }]}>{props.title}</Text>
        {props.ok !== undefined && (
          <View style={[styles.state, { backgroundColor: props.ok ? colors.okSoft : colors.dangerSoft }]}>
            <Icon name={props.ok ? 'check' : 'important'} size={16} color={props.ok ? colors.ok : colors.danger} />
            <Text style={[type.label, { color: props.ok ? colors.ok : colors.danger }]}>{props.ok ? 'OK' : 'Needs action'}</Text>
          </View>
        )}
      </View>
      <Text style={type.body}>{props.why}</Text>
      {props.actions.map((a) => (
        <Button key={a.title} title={a.title} kind="secondary" onPress={() => void a.run()} />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, gap: 16 },
  aside: { paddingHorizontal: 4 },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  state: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 14, paddingLeft: 8, paddingRight: 12, minHeight: 28 },
});
