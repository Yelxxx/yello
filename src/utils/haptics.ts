import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/**
 * Safe haptic feedback wrappers.
 * Gracefully catches rejections on Web and Expo Go runtimes where native
 * haptics suspend exports are unavailable.
 */
export function hapticSelection(): void {
  if (Platform.OS === 'web') return;
  try {
    const promise =
      Platform.OS === 'android'
        ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Clock_Tick)
        : Haptics.selectionAsync();
    promise.catch(() => {});
  } catch {
    // Non-fatal
  }
}

export function hapticLight(): void {
  if (Platform.OS === 'web') return;
  try {
    const promise =
      Platform.OS === 'android'
        ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Virtual_Key)
        : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    promise.catch(() => {});
  } catch {
    // Non-fatal
  }
}

export function hapticMedium(): void {
  if (Platform.OS === 'web') return;
  try {
    const promise =
      Platform.OS === 'android'
        ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Context_Click)
        : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    promise.catch(() => {});
  } catch {
    // Non-fatal
  }
}

export function hapticSuccess(): void {
  if (Platform.OS === 'web') return;
  try {
    const promise =
      Platform.OS === 'android'
        ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm)
        : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    promise.catch(() => {});
  } catch {
    // Non-fatal
  }
}
