import { Platform } from 'react-native';
import Constants from 'expo-constants';
import './src/services/backgroundWidgetSync';

// Register native Android Home Screen Widget headless task handler.
// Safely skipped inside Expo Go where the native AppWidget module is not linked.
if (Platform.OS === 'android' && Constants.executionEnvironment !== 'storeClient') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { registerWidgetTaskHandler } = require('react-native-android-widget');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { widgetTaskHandler } = require('./src/widgets/widgetTaskHandler');
  registerWidgetTaskHandler(widgetTaskHandler);
}

import 'expo-router/entry';
