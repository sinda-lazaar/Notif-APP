// T50: what the alarm needs from the phone, and how to fix each part.
import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee, { AuthorizationStatus } from '@notifee/react-native';
import * as IntentLauncher from 'expo-intent-launcher';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { batteryTip } from '@/features/notifications/brand-tips';
import { ensureNotificationPermission } from '@/features/notifications/device-token';

const DONE_KEY = 'alert-app.phone-setup-done';

export interface PhoneSetupStatus {
  notificationsAllowed: boolean;
  batteryRestricted: boolean;
  brandSettingsAvailable: boolean;
  manufacturer: string | null;
  tip: string;
}

export async function getPhoneSetupStatus(): Promise<PhoneSetupStatus> {
  const settings = await notifee.getNotificationSettings();
  const android = Platform.OS === 'android';
  const power = android ? await notifee.getPowerManagerInfo() : null;
  return {
    notificationsAllowed: settings.authorizationStatus === AuthorizationStatus.AUTHORIZED,
    batteryRestricted: android ? await notifee.isBatteryOptimizationEnabled() : false,
    brandSettingsAvailable: !!power?.activity,
    manufacturer: power?.manufacturer ?? null,
    tip: batteryTip(power?.manufacturer),
  };
}

export const askNotifications = ensureNotificationPermission;
export const openNotificationSettings = () => notifee.openNotificationSettings();
export const openBatterySettings = () => notifee.openBatteryOptimizationSettings();
export const openBrandSettings = () => notifee.openPowerManagerSettings();

/** Android 14+: the user may have to allow full-screen alerts for the app. */
export async function openFullScreenSettings(): Promise<void> {
  const pkg = Constants.expoConfig?.android?.package ?? 'org.inceptum.alertapp';
  try {
    await IntentLauncher.startActivityAsync('android.settings.MANAGE_APP_USE_FULL_SCREEN_INTENT', {
      data: `package:${pkg}`,
    });
  } catch {
    await notifee.openNotificationSettings();
  }
}

export async function isPhoneSetupDone(): Promise<boolean> {
  return (await AsyncStorage.getItem(DONE_KEY)) === 'yes';
}

export async function markPhoneSetupDone(): Promise<void> {
  await AsyncStorage.setItem(DONE_KEY, 'yes');
}
