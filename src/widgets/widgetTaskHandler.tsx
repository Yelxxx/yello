import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { fetchLatestWidgetSnapshot } from '../services/widgetSync';
import { YelloDoodleWidget } from './YelloDoodleWidget';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED': {
      const snapshot = await fetchLatestWidgetSnapshot();
      props.renderWidget(<YelloDoodleWidget snapshot={snapshot} />);
      break;
    }
    case 'WIDGET_CLICK':
    case 'WIDGET_DELETED':
    default:
      break;
  }
}
