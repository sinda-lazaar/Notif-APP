// T46: pushes while the app is open, and taps on notifications.
import notifee, { EventType } from '@notifee/react-native';
import { getMessaging, onMessage } from '@react-native-firebase/messaging';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '@/components/ui';

import { alarm } from '@/features/notifications/alarm';
import { answerFromNotification, handlePush, setTapHandler } from '@/features/notifications/background';
import { notificationText, targetPath } from '@/features/notifications/display-text';
import { parsePushData, shouldRing } from '@/features/notifications/push-data';
import { ringRequestFor } from '@/features/notifications/ring-request';
import { FirstStartSetup } from '@/features/notifications/first-start-setup';
import { OpenRingingAlarm } from '@/features/notifications/open-ringing-alarm';
import { StopRingingWhenAnswered } from '@/features/notifications/stop-ringing-when-answered';

function openPath(path: unknown) {
  // Singular: the same tap can be reported twice, and an alert already open must not open again.
  if (typeof path === 'string' && path.length > 0) router.push(path as never, { dangerouslySingular: true });
}

/** Mount once when a member is logged in. Shows a banner for pushes received while the app is open. */
export function PushHandling() {
  const [banner, setBanner] = useState<{ title: string; body: string; path: string | null } | null>(null);

  useEffect(() => {
    // App open: urgent alerts still ring; others show a banner, and the
    // alert list updates on its own (Realtime).
    const unsubscribe = onMessage(getMessaging(), async (message) => {
      const push = parsePushData(message.data);
      if (!push) return;
      if (shouldRing(push)) {
        await handlePush(message.data);
        router.navigate({ pathname: '/ring/[id]', params: { id: ringRequestFor(push).alertId } });
        return;
      }
      setBanner({ ...notificationText(push), path: targetPath(push) });
    });

    // Tap on a notification, or on its answer button, while the app is open or in the background.
    const unsubscribeEvents = notifee.onForegroundEvent(async (event) => {
      if (event.type === EventType.PRESS) openPath(event.detail.notification?.data?.path);
      // T16: an alarm made by ringLater is now shown: start its sound.
      else if (event.type === EventType.DELIVERED) await alarm.delivered(event.detail.notification?.id ?? '');
      else if (event.type === EventType.DISMISSED) await alarm.dismissed(event.detail.notification?.id ?? '');
      // Answered: leave the alarm screen, which opened when the phone started to ring.
      else if (await answerFromNotification(event)) router.dismissTo('/alerts');
    });

    const removeTapHandler = setTapHandler(openPath);

    // Tap on a notification that started the app from closed.
    notifee.getInitialNotification().then((initial) => openPath(initial?.notification.data?.path));

    return () => {
      unsubscribe();
      unsubscribeEvents();
      removeTapHandler();
    };
  }, []);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 6000);
    return () => clearTimeout(t);
  }, [banner]);

  return (
    <>
      <StopRingingWhenAnswered />
      <OpenRingingAlarm />
      <FirstStartSetup />
      {banner && (
        <Pressable
          accessibilityRole="alert"
          style={styles.banner}
          onPress={() => {
            setBanner(null);
            openPath(banner.path);
          }}
        >
          <Text style={styles.title}>{banner.title}</Text>
          <Text style={styles.body} numberOfLines={2}>
            {banner.body}
          </Text>
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 44,
    left: 12,
    right: 12,
    zIndex: 100,
    elevation: 8,
    backgroundColor: colors.text,
    borderRadius: 12,
    padding: 14,
    gap: 4,
  },
  title: { color: '#fff', fontWeight: '700', fontSize: 15 },
  body: { color: '#eee', fontSize: 14 },
});