import { Platform } from 'react-native';
import {
  AndroidImportance,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';

setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await setNotificationChannelAsync('yello-notes', {
        name: 'Yello! Notes',
        importance: AndroidImportance.DEFAULT,
        vibrationPattern: [0, 120, 80, 120],
        lightColor: '#F4C430',
      });
    }

    const { status: existingStatus } = await getPermissionsAsync();
    if (existingStatus === 'granted') return true;

    const { status } = await requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function triggerLocalPostConfirmation(authorName: string, kindLabel: string) {
  try {
    const granted = await requestNotificationPermission();
    if (!granted) return;

    await scheduleNotificationAsync({
      content: {
        title: `New ${kindLabel} on Yello!`,
        body: `${authorName} left a little note on your shared board.`,
      },
      trigger: null,
    });
  } catch {
    // Graceful no-op in unsupported environments
  }
}
