import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, colors } from '@/components/ui';
import {
  askNotifications,
  getPhoneSetupStatus,
  markPhoneSetupDone,
  openBatterySettings,
  openBrandSettings,
  openFullScreenSettings,
  openNotificationSettings,
  type PhoneSetupStatus,
} from '@/features/notifications/phone-setup';

// T50: set up the phone so alerts are not blocked. Shown once at first start,
// and can be reopened from Settings.
export default function PhoneSetup() {
  const [status, setStatus] = useState<PhoneSetupStatus | null>(null);
  const refresh = useCallback(() => {
    getPhoneSetupStatus()
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);
  useFocusEffect(refresh);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Set up this phone' }} />
      <Text style={styles.intro}>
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
        <Text style={styles.warn}>
          Notifications are off: you will not receive alerts. You can fix it later in Settings, "Set up this
          phone".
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
    <View style={styles.step}>
      <View style={styles.stepHead}>
        <Text style={styles.stepTitle}>{props.title}</Text>
        {props.ok !== undefined && (
          <Text style={{ color: props.ok ? colors.ok : colors.danger, fontWeight: '700' }}>
            {props.ok ? 'OK' : 'Needs action'}
          </Text>
        )}
      </View>
      <Text style={styles.why}>{props.why}</Text>
      {props.actions.map((a) => (
        <Button key={a.title} title={a.title} kind="secondary" onPress={() => void a.run()} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14, backgroundColor: colors.bg },
  intro: { fontSize: 16, color: colors.text },
  step: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, gap: 8 },
  stepHead: { flexDirection: 'row', justifyContent: 'space-between' },
  stepTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  why: { color: colors.muted, fontSize: 14 },
  warn: { color: colors.danger, fontSize: 15 },
});
