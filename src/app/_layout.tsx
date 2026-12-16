import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { YelloProvider, useYello } from '../context/YelloContext';
import { PresenceProvider } from '../hooks/usePartnerPresence';
import { registerBackgroundWidgetPushTask } from '../services/backgroundWidgetSync';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { SunflowerLoader } from '../components/SunflowerLoader';

WebBrowser.maybeCompleteAuthSession();

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <View style={styles.errorWrap}>
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Text style={styles.errorBody}>{this.state.error.message}</Text>
          <Pressable
            onPress={() => this.setState({ error: null })}
            style={styles.retryBtn}
          >
            <Text style={styles.retryBtnText}>Reload Board</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

function RootNavigator() {
  const { session, isLoading } = useYello();
  const segments = useSegments();
  const router = useRouter();
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    registerBackgroundWidgetPushTask();
    const timer = setTimeout(() => setIntroDone(true), 950);
    return () => clearTimeout(timer);
  }, []);

  const showLoader = isLoading || !introDone;

  useEffect(() => {
    if (showLoader) return;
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
  }, [session, showLoader, segments, router]);

  if (showLoader) {
    return (
      <View style={styles.splash}>
        <SunflowerLoader size={100} label="Yello!" />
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
      <Stack.Screen
        name="profile"
        options={{ presentation: 'modal', animation: 'fade' }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppErrorBoundary>
          <YelloProvider>
            <PresenceProvider>
              <StatusBar style="dark" />
              <RootNavigator />
            </PresenceProvider>
          </YelloProvider>
        </AppErrorBoundary>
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
  errorWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.ink,
  },
  errorBody: {
    fontSize: 13,
    color: Colors.inkSecondary,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 12,
    borderRadius: Radius.pill,
  },
  retryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.ink,
  },
});
