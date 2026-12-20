// T46: pushes while the app is open, and taps on notifications.
import notifee, { EventType } from '@notifee/react-native';
import { getMessaging, onMessage } from '@react-native-firebase/messaging';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '@/components/ui';

import { handlePush } from '@/features/notifications/background';
import { notificationText, targetPath } from '@/features/notifications/display-text';
import { parsePushData, shouldRing } from '@/features/notifications/push-data';
import { FirstStartSetup } from '@/features/notifications/first-start-setup';
import { OpenRingingAlarm } from '@/features/notifications/open-ringing-alarm';
import { StopRingingWhenAnswered } from '@/features/notifications/stop-ringing-when-answered';

function openPath(path: unknown) {
  if (typeof path === 'string' && path.length > 0) router.push(path as never);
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
        return;
      }
      setBanner({ ...notificationText(push), path: targetPath(push) });
    });

    // Tap on a notification while the app is open or in the background.
    const unsubscribeEvents = notifee.onForegroundEvent(({ type, detail }) => {
      if (type === EventType.PRESS) openPath(detail.notification?.data?.path);
    });

    // Tap on a notification that started the app from closed.
    notifee.getInitialNotification().then((initial) => openPath(initial?.notification.data?.path));

    return () => {
      unsubscribe();
      unsubscribeEvents();
    };
  }, []);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 6000);
    return () => clearTimeout(t);
  }, [banner]);

  if (!banner) {
    return (
      <>
        <StopRingingWhenAnswered />
        <OpenRingingAlarm />
        <FirstStartSetup />
      </>
    );
  }
  return (
    <>
      <StopRingingWhenAnswered />
      <OpenRingingAlarm />
      <FirstStartSetup />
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
