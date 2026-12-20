// T13: the phone's Firebase Cloud Messaging token.
// Needs app/google-services.json (from the Firebase project, T7). That file is
// not in the repository: each member copies it from the shared safe place.

import {
  getMessaging,
  getToken,
  onTokenRefresh,
  registerDeviceForRemoteMessages,
} from '@react-native-firebase/messaging';

/** The FCM token of this phone. Throws if Firebase is not set up in this build. */
export async function getFcmToken(): Promise<string> {
  const messaging = getMessaging();
  await registerDeviceForRemoteMessages(messaging);
  return getToken(messaging);
}

/** Calls onToken whenever Firebase gives this phone a new token. */
export function watchFcmToken(onToken: (token: string) => void): () => void {
  return onTokenRefresh(getMessaging(), onToken);
}
