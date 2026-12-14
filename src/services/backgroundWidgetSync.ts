import * as TaskManager from 'expo-task-manager';
import { registerTaskAsync } from 'expo-notifications';
import Constants from 'expo-constants';
import { fetchLatestWidgetSnapshot, pushUpdateToAndroidHomeWidget } from './widgetSync';

export const BACKGROUND_WIDGET_NOTIFICATION_TASK = 'YELLO_BACKGROUND_WIDGET_PUSH';

/**
 * Background notification task that wakes up Android when a silent FCM data push
 * arrives (even if Yello! is completely closed), fetches the partner's new doodle,
 * and redraws the Android Home Screen Widget immediately.
 */
if (!TaskManager.isTaskDefined(BACKGROUND_WIDGET_NOTIFICATION_TASK)) {
  TaskManager.defineTask(BACKGROUND_WIDGET_NOTIFICATION_TASK, async () => {
    try {
      const snapshot = await fetchLatestWidgetSnapshot();
      await pushUpdateToAndroidHomeWidget(snapshot);
    } catch {
      // Never crash background worker
    }
  });
}

export async function registerBackgroundWidgetPushTask(): Promise<void> {
  if (Constants.executionEnvironment === 'storeClient') return;

  try {
    await registerTaskAsync(BACKGROUND_WIDGET_NOTIFICATION_TASK);
  } catch {
    // Graceful no-op on platforms/environments where background task registration is unsupported
  }
}
