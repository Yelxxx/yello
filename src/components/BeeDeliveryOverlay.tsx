import React, { useEffect, useState } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, Text, View } from 'react-native';
import { hapticSuccess } from '../utils/haptics';
import { Colors, Radius, Shadows } from '../theme/tokens';
import { BeeMark } from './Motifs';

export interface BeeDeliveryEvent {
  id: string;
  paperColor: string;
  authorName: string;
}

interface BeeDeliveryOverlayProps {
  delivery: BeeDeliveryEvent | null;
  onComplete: () => void;
}

/**
 * Plays a cute ~2.3s wandering bee delivery animation across the screen
 * whenever a note or doodle is posted, dropping the tiny note onto the board
 * before zooming off.
 */
export function BeeDeliveryOverlay({ delivery, onComplete }: BeeDeliveryOverlayProps) {
  const [posX] = useState(() => new Animated.Value(-80));
  const [posY] = useState(() => new Animated.Value(180));
  const [tilt] = useState(() => new Animated.Value(0));
  const [noteDropY] = useState(() => new Animated.Value(0));
  const [noteOpacity] = useState(() => new Animated.Value(1));
  const [toastOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!delivery) return;

    const { width: W, height: H } = Dimensions.get('window');

    posX.setValue(-64);
    posY.setValue(H * 0.26);
    tilt.setValue(0);
    noteDropY.setValue(0);
    noteOpacity.setValue(1);
    toastOpacity.setValue(0);

    // Gentle wandering flight path (~2.1s across 4 playful waypoints)
    const wanderSequence = Animated.sequence([
      Animated.parallel([
        Animated.timing(posX, {
          toValue: W * 0.68,
          duration: 540,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(posY, {
          toValue: H * 0.16,
          duration: 540,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(tilt, {
          toValue: 1,
          duration: 540,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(posX, {
          toValue: W * 0.18,
          duration: 560,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(posY, {
          toValue: H * 0.42,
          duration: 560,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(tilt, {
          toValue: -1,
          duration: 560,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(posX, {
          toValue: W * 0.72,
          duration: 520,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(posY, {
          toValue: H * 0.5,
          duration: 520,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(tilt, {
          toValue: 0.8,
          duration: 520,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(posX, {
          toValue: W * 0.44,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(posY, {
          toValue: H * 0.36,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(tilt, {
          toValue: 0,
          duration: 480,
          useNativeDriver: true,
        }),
      ]),
    ]);

    // Drop the note + show tiny confirmation + bee flies away
    const dropAndExit = Animated.sequence([
      Animated.parallel([
        Animated.timing(noteDropY, {
          toValue: 64,
          duration: 380,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(noteOpacity, {
          toValue: 0,
          duration: 380,
          useNativeDriver: true,
        }),
        Animated.timing(toastOpacity, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(posX, {
          toValue: W + 90,
          duration: 480,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(posY, {
          toValue: H * 0.08,
          duration: 480,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(toastOpacity, {
          toValue: 0,
          delay: 300,
          duration: 280,
          useNativeDriver: true,
        }),
      ]),
    ]);

    wanderSequence.start(({ finished }) => {
      if (!finished) return;
      hapticSuccess();

      dropAndExit.start(({ finished: done }) => {
        if (!done) return;
        onComplete();
      });
    });

    return () => {
      posX.stopAnimation();
      posY.stopAnimation();
      tilt.stopAnimation();
      noteDropY.stopAnimation();
      noteOpacity.stopAnimation();
      toastOpacity.stopAnimation();
    };
  }, [delivery, onComplete, posX, posY, tilt, noteDropY, noteOpacity, toastOpacity]);

  if (!delivery) return null;

  const rotate = tilt.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-16deg', '0deg', '16deg'],
  });

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Animated.View
        style={[
          styles.beeCarrier,
          {
            transform: [{ translateX: posX }, { translateY: posY }, { rotate }],
          },
        ]}
      >
        <BeeMark size={46} />

        {/* Tiny folded note carried beneath the bee */}
        <Animated.View
          style={[
            styles.miniNote,
            Shadows.soft,
            {
              backgroundColor: delivery.paperColor || '#FFF7CC',
              opacity: noteOpacity,
              transform: [{ translateY: noteDropY }],
            },
          ]}
        >
          <View style={styles.miniNoteLine} />
          <View style={[styles.miniNoteLine, { width: 14 }]} />
        </Animated.View>
      </Animated.View>

      <Animated.View style={[styles.toastWrap, { opacity: toastOpacity }]}>
        <View style={[styles.toastPill, Shadows.soft]}>
          <Text style={styles.toastText}>New note from {delivery.authorName}</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 99,
  },
  beeCarrier: {
    position: 'absolute',
    top: 0,
    left: 0,
    alignItems: 'center',
  },
  miniNote: {
    marginTop: -6,
    width: 28,
    height: 22,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    padding: 4,
    justifyContent: 'center',
    gap: 3,
  },
  miniNoteLine: {
    height: 2,
    width: 18,
    borderRadius: 2,
    backgroundColor: Colors.inkSecondary,
    opacity: 0.45,
  },
  toastWrap: {
    position: 'absolute',
    bottom: 28,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  toastPill: {
    backgroundColor: Colors.ink,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radius.pill,
  },
  toastText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.surface,
  },
});
