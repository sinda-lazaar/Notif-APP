// T45: the server always has the right FCM token for each member.
// - after login: save the token (save_device_token, T23)
// - when Firebase changes the token: save the new one
// - at logout: remove it, so a logged-out phone gets no alerts

import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee, { AuthorizationStatus } from '@notifee/react-native';
import { deleteToken, getMessaging } from '@react-native-firebase/messaging';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

import { getFcmToken, watchFcmToken } from '@/features/notifications/fcm';

const STORED_TOKEN_KEY = 'alert-app.fcm-token';

/** Asks for the notification permission if it was never asked. Returns true if allowed. */
export async function ensureNotificationPermission(): Promise<boolean> {
  const settings = await notifee.getNotificationSettings();
  if (settings.authorizationStatus === AuthorizationStatus.AUTHORIZED) return true;
  if (settings.authorizationStatus === AuthorizationStatus.DENIED) {
    // Android does not show the question again once refused: T50 explains how to fix it.
    const again = await notifee.requestPermission();
    return again.authorizationStatus === AuthorizationStatus.AUTHORIZED;
  }
  const result = await notifee.requestPermission();
  return result.authorizationStatus === AuthorizationStatus.AUTHORIZED;
}

async function save(token: string): Promise<void> {
  const { error } = await supabase().rpc('save_device_token', {
    p_token: token,
    p_platform: Platform.OS === 'ios' ? 'ios' : 'android',
  });
  if (error) throw error;
  await AsyncStorage.setItem(STORED_TOKEN_KEY, token);
}

/** Saves this phone's token for the logged-in member, and keeps it up to date. Returns a stop function. */
export function startDeviceTokenSync(onError: (message: string) => void): () => void {
  let stopped = false;
  (async () => {
    try {
      await ensureNotificationPermission();
      const token = await getFcmToken();
      if (!stopped) await save(token);
    } catch (e) {
      onError(`Could not register this phone for alerts: ${(e as Error).message}`);
    }
  })();
  const unwatch = watchFcmToken((token) => {
    if (!stopped) save(token).catch((e: Error) => onError(e.message));
  });
  return () => {
    stopped = true;
    unwatch();
  };
}

/** Removes this phone's token before logout. Never blocks the logout itself. */
export async function removeDeviceToken(): Promise<void> {
  try {
    const token = await AsyncStorage.getItem(STORED_TOKEN_KEY);
    if (token) await supabase().from('device_tokens').delete().eq('token', token);
    await AsyncStorage.removeItem(STORED_TOKEN_KEY);
    // A new token is made at the next login, so an old one cannot come back.
    await deleteToken(getMessaging());
  } catch {
    // Offline logout: the token stays on the server until the next login of
    // any member on this phone moves it (save_device_token).
  }
}
