import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Activity, Archive, HeartHandshake, LayoutGrid } from 'lucide-react-native';
import Svg, { Defs, Line, Pattern, Rect } from 'react-native-svg';
import { Colors, Radius, Shadows } from '../../theme/tokens';
import { PresenceProvider } from '../../hooks/usePartnerPresence';

/**
 * Diagonal warm honey-brown & white woven gingham plaid background
 * clipped cleanly inside the floating oval nav bar.
 */
function DiagonalGinghamBackground() {
  return (
    <View style={styles.checkeredWrap}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern
            id="twillWeave"
            patternUnits="userSpaceOnUse"
            width={6}
            height={6}
            patternTransform="rotate(45)"
          >
            <Rect x={0} y={0} width={6} height={6} fill="#FFFFFF" />
            <Rect x={0} y={0} width={2.8} height={6} fill="#B6812C" fillOpacity={0.24} />
          </Pattern>

          {/* 44x44 gingham plaid tile rotated 45 degrees for diagonal checks */}
          <Pattern
            id="diagonalGinghamPlaid"
            patternUnits="userSpaceOnUse"
            width={44}
            height={44}
            patternTransform="rotate(45)"
          >
            <Rect x={0} y={0} width={44} height={44} fill="#FFFFFF" />
            <Rect x={0} y={22} width={44} height={22} fill="url(#twillWeave)" />
            <Rect x={22} y={0} width={22} height={44} fill="url(#twillWeave)" />
            <Rect x={22} y={22} width={22} height={22} fill="#B6812C" fillOpacity={0.32} />
            <Line
              x1={0}
              y1={33}
              x2={44}
              y2={33}
              stroke="#FFFFFF"
              strokeWidth={0.9}
              strokeDasharray="2 3"
              strokeOpacity={0.7}
            />
            <Line
              x1={33}
              y1={0}
              x2={33}
              y2={44}
              stroke="#FFFFFF"
              strokeWidth={0.9}
              strokeDasharray="2 3"
              strokeOpacity={0.7}
            />
          </Pattern>
        </Defs>
        <Rect x={0} y={0} width="100%" height="100%" fill="url(#diagonalGinghamPlaid)" />
        <Rect x={0} y={0} width="100%" height="100%" fill="#FFFDF7" fillOpacity={0.38} />
      </Svg>
    </View>
  );
}

function TabIconBadge({
  focused,
  children,
}: {
  focused: boolean;
  children: React.ReactNode;
}) {
  return <View style={[styles.iconPill, focused && styles.iconPillActive]}>{children}</View>;
}

export default function TabsLayout() {
  return (
    <PresenceProvider>
      <Tabs
      screenOptions={{
        headerShown: false,
        animation: Platform.OS === 'web' ? 'fade' : 'shift',
        tabBarActiveTintColor: Colors.ink,
        tabBarInactiveTintColor: '#3B2814',
        tabBarBackground: () => <DiagonalGinghamBackground />,
        tabBarStyle: {
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: Platform.OS === 'ios' ? 20 : 12,
          height: 76,
          borderRadius: Radius.pill,
          backgroundColor: 'transparent',
          borderTopWidth: 1.5,
          borderWidth: 1.5,
          borderColor: 'rgba(182, 129, 44, 0.45)',
          paddingTop: 6,
          paddingBottom: 8,
          paddingHorizontal: 8,
          ...Shadows.card,
        },
        tabBarItemStyle: {
          justifyContent: 'center',
          alignItems: 'center',
          paddingVertical: 2,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
          letterSpacing: 0.1,
          marginTop: 3,
          backgroundColor: 'rgba(255, 253, 247, 0.92)',
          paddingHorizontal: 6,
          paddingVertical: 1,
          borderRadius: 6,
          overflow: 'hidden',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Board',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconBadge focused={focused}>
              <LayoutGrid size={size - 4} color={color} />
            </TabIconBadge>
          ),
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: 'Activity',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconBadge focused={focused}>
              <Activity size={size - 4} color={color} />
            </TabIconBadge>
          ),
        }}
      />
      <Tabs.Screen
        name="archive"
        options={{
          title: 'Archive',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconBadge focused={focused}>
              <Archive size={size - 4} color={color} />
            </TabIconBadge>
          ),
        }}
      />
      <Tabs.Screen
        name="space"
        options={{
          title: 'Space',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconBadge focused={focused}>
              <HeartHandshake size={size - 4} color={color} />
            </TabIconBadge>
          ),
        }}
      />
    </Tabs>
    </PresenceProvider>
  );
}

const styles = StyleSheet.create({
  checkeredWrap: {
    flex: 1,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  iconPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255, 253, 247, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(182, 129, 44, 0.35)',
  },
  iconPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primaryDeep,
  },
});
