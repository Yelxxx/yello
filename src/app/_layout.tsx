import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { YelloProvider, useYello } from '../context/YelloContext';
import { registerBackgroundWidgetPushTask } from '../services/backgroundWidgetSync';
import { Colors } from '../theme/tokens';
import { SunflowerMark } from '../components/Motifs';

function RootNavigator() {
  const { session, isLoading } = useYello();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    registerBackgroundWidgetPushTask();
  }, []);

  useEffect(() => {
    if (isLoading) return;
    const current = segments[0];

    if (!session) {
      if (current !== 'auth') {
        router.replace('/auth');
      }
      return;
    }

    if (!session.isPaired) {
      if (current !== 'pair') {
        router.replace('/pair');
      }
      return;
    }

    if (current === 'auth' || current === 'pair') {
      router.replace('/');
    }
  }, [session, isLoading, segments, router]);

  if (isLoading) {
    return (
      <View style={styles.splash}>
        <SunflowerMark size={52} />
        <ActivityIndicator color={Colors.primaryDeep} style={{ marginTop: 16 }} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="auth" options={{ animation: 'fade' }} />
      <Stack.Screen name="pair" options={{ animation: 'fade' }} />
      <Stack.Screen
        name="create-doodle"
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen
        name="create-note"
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen
        name="create-polaroid"
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen
        name="create-voice"
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <YelloProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </YelloProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
});
