import { Platform } from 'react-native';
import { supabase } from './supabase';

const VAPID_PUBLIC_KEY = process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY ?? '';

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Registers the Yello! Service Worker, requests Web Push permission (including
 * iOS 16.4+ Home Screen PWAs), and saves the PushSubscription JSON to Supabase.
 */
export async function subscribeToWebPush(userId: string): Promise<string> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return 'Web Push is only used in browser / PWA mode.';
  }

  if (!('serviceWorker' in navigator)) {
    return 'Service workers are not supported in this browser.';
  }

  if (!('PushManager' in window) || !('Notification' in window)) {
    return 'On iPhone, tap Share -> Add to Home Screen first, then open Yello! from your Home Screen icon to enable notifications.';
  }

  if (!VAPID_PUBLIC_KEY.trim()) {
    return 'Add EXPO_PUBLIC_VAPID_PUBLIC_KEY to your environment variables to activate Web Push.';
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return 'Notification permission was not granted.';
    }

    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
    }

    if (supabase) {
      const { error } = await supabase
        .from('profiles')
        .update({ web_push_subscription: subscription.toJSON() })
        .eq('id', userId);

      if (error) {
        return `Could not save push subscription: ${error.message}`;
      }
    }

    return 'Push notifications enabled on this device.';
  } catch (err) {
    return err instanceof Error ? err.message : 'Could not enable Web Push notifications.';
  }
}
