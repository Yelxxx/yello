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
 * Enables instant notifications on Web / PWA (works immediately without VAPID keys,
 * and also registers closed-app Web Push when EXPO_PUBLIC_VAPID_PUBLIC_KEY is set).
 */
export async function subscribeToWebPush(userId: string): Promise<string> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return 'Web notifications are only used in browser / PWA mode.';
  }

  if (!('Notification' in window)) {
    return 'On iPhone, tap Share -> Add to Home Screen first, then open Yello! from your Home Screen icon to enable notifications.';
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return 'Notification permission was blocked. Enable it in your browser site settings.';
    }

    let registration: ServiceWorkerRegistration | null = null;
    if ('serviceWorker' in navigator) {
      registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;
    }

    // If VAPID public key is configured, also subscribe for closed-app Web Push
    if (registration && 'PushManager' in window && VAPID_PUBLIC_KEY.trim()) {
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        });
      }

      if (supabase) {
        await supabase
          .from('profiles')
          .update({ web_push_subscription: subscription.toJSON() })
          .eq('id', userId);
      }
    }

    // Send an immediate confirmation notification so the user sees it working
    await showInstantWebNotification('Yello!', 'Notifications are now enabled.');
    return 'Notifications enabled! You will be alerted instantly when your partner posts.';
  } catch (err) {
    return err instanceof Error ? err.message : 'Could not enable notifications.';
  }
}

/**
 * Fires an instant OS notification on Web / PWA when a partner posts a new item.
 */
export async function showInstantWebNotification(title: string, body: string): Promise<void> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration('/');
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: '/icon-512.png',
          badge: '/icon-192.png',
          data: { url: '/' },
        });
        return;
      }
    }
    new Notification(title, { body, icon: '/icon-512.png' });
  } catch {
    // Non-fatal
  }
}
