import React, { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { Clock, Send } from 'lucide-react-native';
import { Colors, Radius, Shadows, Spacing } from '../theme/tokens';
import { formatRelativeTime } from '../utils/time';
import { hapticMedium } from '../utils/haptics';
import { BeeMark, SunflowerMark } from './Motifs';

interface BeeBuzzCardProps {
  partnerName: string;
  isOnline: boolean;
  lastSeenAt: string | null;
  timezone: string;
  onSendBuzz: () => Promise<void>;
}

function formatClock(date: Date, timeZone: string): string {
  try {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone,
    });
  } catch {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
}

export function BeeBuzzCard({
  partnerName,
  isOnline,
  lastSeenAt,
  timezone,
  onSendBuzz,
}: BeeBuzzCardProps) {
  const [now, setNow] = useState(() => new Date());
  const [sentNotice, setSentNotice] = useState(false);
  const [buzzAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  const handleBuzz = async () => {
    if (sentNotice) return;
    hapticMedium();
    setSentNotice(true);

    Animated.sequence([
      Animated.timing(buzzAnim, {
        toValue: 1,
        duration: 90,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.timing(buzzAnim, {
        toValue: -1,
        duration: 90,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.timing(buzzAnim, {
        toValue: 0,
        duration: 90,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();

    await onSendBuzz();
    setTimeout(() => setSentNotice(false), 2200);
  };

  const beeTranslateX = buzzAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [-5, 0, 5],
  });

  return (
    <View style={[styles.card, Shadows.card]}>
      <View style={styles.topRow}>
        <View style={styles.avatarWrap}>
          <SunflowerMark size={28} />
          <View
            style={[
              styles.statusDot,
              isOnline ? styles.statusOnline : styles.statusOffline,
            ]}
          />
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.partnerName} numberOfLines={1}>
            {partnerName}
          </Text>
          <Text style={styles.statusLine} numberOfLines={1}>
            {isOnline
              ? 'Online now'
              : lastSeenAt
              ? `Last active ${formatRelativeTime(lastSeenAt)}`
              : 'Thinking of you'}
          </Text>
        </View>

        <View style={styles.timePill}>
          <Clock size={12} color={Colors.inkSecondary} />
          <Text style={styles.timeText}>{formatClock(now, timezone)}</Text>
        </View>
      </View>

      <Pressable
        onPress={handleBuzz}
        style={({ pressed }) => [
          styles.buzzBtn,
          sentNotice && styles.buzzBtnSent,
          pressed && styles.pressed,
        ]}
      >
        <Animated.View style={{ transform: [{ translateX: beeTranslateX }] }}>
          <BeeMark size={22} />
        </Animated.View>
        <Text style={styles.buzzText}>
          {sentNotice ? `Buzz sent to ${partnerName}` : `Send a Buzz to ${partnerName}`}
        </Text>
        <Send size={14} color={Colors.ink} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surfaceWarm,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.primarySoft,
    gap: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatarWrap: {
    width: 46,
    height: 46,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 99,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  statusOnline: {
    backgroundColor: '#4CAF50',
  },
  statusOffline: {
    backgroundColor: Colors.inkMuted,
  },
  partnerName: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.ink,
  },
  statusLine: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.inkSecondary,
    marginTop: 1,
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 253, 247, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  timeText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.ink,
  },
  buzzBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: 12,
    paddingHorizontal: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.primaryDeep,
  },
  buzzBtnSent: {
    backgroundColor: Colors.surface,
    borderColor: Colors.borderStrong,
  },
  buzzText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.ink,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.99 }],
  },
});
