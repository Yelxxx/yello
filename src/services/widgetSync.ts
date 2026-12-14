import React from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { BoardItem, DoodleStroke, WidgetSnapshot } from '../types/yello';
import { isSupabaseConfigured, supabase } from './supabase';
import { YelloDoodleWidget } from '../widgets/YelloDoodleWidget';

const WIDGET_SNAPSHOT_KEY = '@yello/latest_widget_snapshot';
const WIDGET_COUPLE_ID_KEY = '@yello/active_couple_id';

export const ANDROID_WIDGET_NAME = 'YelloDoodleWidget';

function isRunningInExpoGo(): boolean {
  return Constants.executionEnvironment === 'storeClient';
}

export async function saveActiveCoupleIdForWidget(coupleId: string | null): Promise<void> {
  try {
    if (coupleId) {
      await AsyncStorage.setItem(WIDGET_COUPLE_ID_KEY, coupleId);
    } else {
      await AsyncStorage.removeItem(WIDGET_COUPLE_ID_KEY);
    }
  } catch {
    // Non-fatal
  }
}

/**
 * Triggers a live native Android Home Screen Widget redraw (safely skipped in Expo Go).
 */
export async function pushUpdateToAndroidHomeWidget(snapshot: WidgetSnapshot | null): Promise<void> {
  if (Platform.OS !== 'android' || isRunningInExpoGo()) return;

  try {
    const { requestWidgetUpdate } = await import('react-native-android-widget');
    await requestWidgetUpdate({
      widgetName: ANDROID_WIDGET_NAME,
      renderWidget: () => React.createElement(YelloDoodleWidget, { snapshot }),
    });
  } catch {
    // Safe fallback when native widget module is not linked
  }
}

/**
 * Prompts Android OS to pin the Yello! widget straight onto the user's home screen
 * (works on native preview/production APK builds).
 */
export async function requestPinAndroidWidget(): Promise<'pinned' | 'expo-go' | 'unsupported'> {
  if (Platform.OS !== 'android') return 'unsupported';
  if (isRunningInExpoGo()) return 'expo-go';

  try {
    const { requestPinWidget } = await import('react-native-android-widget');
    await requestPinWidget({ widgetName: ANDROID_WIDGET_NAME });
    return 'pinned';
  } catch {
    return 'unsupported';
  }
}

/**
 * Persists the latest pinned doodle snapshot and immediately updates the Android Home Screen Widget.
 * Strictly displays doodles only (matching the in-app drawing canvas + author tag).
 */
export async function syncWidgetSnapshot(item: BoardItem | null): Promise<WidgetSnapshot | null> {
  if (!item || item.type !== 'doodle' || !item.strokes || item.strokes.length === 0) {
    return null;
  }

  const snapshot: WidgetSnapshot = {
    itemId: item.id,
    authorName: item.authorName,
    paperColor: item.paperColor,
    strokes: item.strokes,
    updatedAt: item.createdAt,
  };

  try {
    await AsyncStorage.setItem(WIDGET_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // Non-fatal
  }

  await pushUpdateToAndroidHomeWidget(snapshot);
  return snapshot;
}

export async function getCachedWidgetSnapshot(): Promise<WidgetSnapshot | null> {
  try {
    const raw = await AsyncStorage.getItem(WIDGET_SNAPSHOT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WidgetSnapshot;
  } catch {
    return null;
  }
}

/**
 * Fetches the freshest doodle from Supabase when running in the background (closed app)
 * and falls back to the cached local snapshot when offline or before Supabase is configured.
 */
export async function fetchLatestWidgetSnapshot(): Promise<WidgetSnapshot | null> {
  try {
    if (isSupabaseConfigured && supabase) {
      const coupleId = await AsyncStorage.getItem(WIDGET_COUPLE_ID_KEY);
      if (coupleId) {
        const { data } = await supabase
          .from('board_items')
          .select('id, author_name, paper_color, strokes_json, created_at')
          .eq('couple_id', coupleId)
          .eq('type', 'doodle')
          .order('pinned_to_widget', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (data && Array.isArray(data.strokes_json) && data.strokes_json.length > 0) {
          const fresh: WidgetSnapshot = {
            itemId: data.id as string,
            authorName: (data.author_name as string) || 'Partner',
            paperColor: (data.paper_color as string) || '#FFF7CC',
            strokes: data.strokes_json as DoodleStroke[],
            updatedAt: data.created_at as string,
          };
          await AsyncStorage.setItem(WIDGET_SNAPSHOT_KEY, JSON.stringify(fresh));
          return fresh;
        }
      }
    }
  } catch {
    // Fall back to cached snapshot below
  }

  return getCachedWidgetSnapshot();
}
