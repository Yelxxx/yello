import React, { useEffect, useState } from 'react';
import { Animated, Dimensions, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { hapticLight, hapticSuccess } from '../utils/haptics';
import { Colors, Radius, Shadows, Spacing } from '../theme/tokens';
import { BeeMark, TapeStrip } from './Motifs';

export interface BeeDeliveryEvent {
  id: string;
  paperColor: string;
  authorName: string;
  noteText: string;
}

interface BeeDeliveryOverlayProps {
  delivery: BeeDeliveryEvent | null;
  onComplete: () => void;
}

interface Waypoint {
  x: number; // fraction of screen width (can be outside 0..1 for offscreen entry/exit)
  y: number; // fraction of screen height
  tilt: number; // -1..1
}

interface FlightRoute {
  start: Waypoint;
  waypoints: Waypoint[];
  exit: Waypoint;
}

const FLIGHT_ROUTES: FlightRoute[] = [
  // Route 0: Enters from left side
  {
    start: { x: -0.22, y: 0.28, tilt: 0.4 },
    waypoints: [
      { x: 0.66, y: 0.16, tilt: 1 },
      { x: 0.14, y: 0.44, tilt: -1 },
      { x: 0.68, y: 0.52, tilt: 0.7 },
      { x: 0.38, y: 0.36, tilt: 0 },
    ],
    exit: { x: 1.25, y: 0.06, tilt: 0.8 },
  },
  // Route 1: Enters from bottom-right
  {
    start: { x: 1.18, y: 0.86, tilt: -0.8 },
    waypoints: [
      { x: 0.22, y: 0.62, tilt: -1 },
      { x: 0.72, y: 0.28, tilt: 1 },
      { x: 0.24, y: 0.22, tilt: -0.6 },
      { x: 0.38, y: 0.36, tilt: 0 },
    ],
    exit: { x: -0.25, y: 0.1, tilt: -0.9 },
  },
  // Route 2: Enters from top
  {
    start: { x: 0.45, y: -0.18, tilt: 0.2 },
    waypoints: [
      { x: 0.14, y: 0.26, tilt: -1 },
      { x: 0.74, y: 0.38, tilt: 1 },
      { x: 0.28, y: 0.58, tilt: -0.7 },
      { x: 0.38, y: 0.36, tilt: 0 },
    ],
    exit: { x: 1.22, y: 0.78, tilt: 0.9 },
  },
  // Route 3: Enters from top-right
  {
    start: { x: 1.18, y: 0.1, tilt: -0.6 },
    waypoints: [
      { x: 0.2, y: 0.22, tilt: -1 },
      { x: 0.68, y: 0.54, tilt: 1 },
      { x: 0.18, y: 0.48, tilt: -0.8 },
      { x: 0.38, y: 0.36, tilt: 0 },
    ],
    exit: { x: 1.24, y: 0.18, tilt: 0.8 },
  },
];

// Varied total flight durations between 2.2s and 3.0s (smooth, natural pace)
const FLIGHT_DURATIONS_MS = [2200, 3000, 2500, 2900];

const TRAIL_DOTS = [
  { size: 9, delay: 80, opacity: 0.75 },
  { size: 7, delay: 165, opacity: 0.52 },
  { size: 5, delay: 250, opacity: 0.32 },
] as const;

let deliveryCounter = 0;

/**
 * 1. A large cute bee (2x size) with a 3-dot trailing path wanders across the
 *    receiver's screen along a varied route for 1.5s–3.0s.
 * 2. Upon arrival, it drops the note which immediately springs open as a sticky
 *    note stuck onto the screen while the bee zooms off.
 */
export function BeeDeliveryOverlay({ delivery, onComplete }: BeeDeliveryOverlayProps) {
  const [openedId, setOpenedId] = useState<string | null>(null);

  const [posX] = useState(() => new Animated.Value(-120));
  const [posY] = useState(() => new Animated.Value(180));
  const [tilt] = useState(() => new Animated.Value(0));
  const [miniNoteOpacity] = useState(() => new Animated.Value(1));
  const [trailOpacity] = useState(() => new Animated.Value(1));

  // 3 trailing dots following behind the bee
  const [dot1X] = useState(() => new Animated.Value(-120));
  const [dot1Y] = useState(() => new Animated.Value(180));
  const [dot2X] = useState(() => new Animated.Value(-120));
  const [dot2Y] = useState(() => new Animated.Value(180));
  const [dot3X] = useState(() => new Animated.Value(-120));
  const [dot3Y] = useState(() => new Animated.Value(180));

  // Sticky note reveal animation
  const [stickyScale] = useState(() => new Animated.Value(0.35));
  const [stickyOpacity] = useState(() => new Animated.Value(0));
  const [backdropOpacity] = useState(() => new Animated.Value(0));

  const isStickyOpen = Boolean(delivery && openedId === delivery.id);

  useEffect(() => {
    if (!delivery) return;

    const { width: W, height: H } = Dimensions.get('window');
    const routeIndex = deliveryCounter % FLIGHT_ROUTES.length;
    const durationIndex = deliveryCounter % FLIGHT_DURATIONS_MS.length;
    deliveryCounter += 1;

    const route = FLIGHT_ROUTES[routeIndex];
    const totalDuration = FLIGHT_DURATIONS_MS[durationIndex];
    const legDuration = Math.round(totalDuration / route.waypoints.length);

    const startX = W * route.start.x;
    const startY = H * route.start.y;

    posX.setValue(startX);
    posY.setValue(startY);
    tilt.setValue(route.start.tilt);
    miniNoteOpacity.setValue(1);
    trailOpacity.setValue(1);
    stickyScale.setValue(0.35);
    stickyOpacity.setValue(0);
    backdropOpacity.setValue(0);

    const dotPairs = [
      { x: dot1X, y: dot1Y, delay: TRAIL_DOTS[0].delay },
      { x: dot2X, y: dot2Y, delay: TRAIL_DOTS[1].delay },
      { x: dot3X, y: dot3Y, delay: TRAIL_DOTS[2].delay },
    ];

    dotPairs.forEach((d) => {
      d.x.setValue(startX);
      d.y.setValue(startY);
    });

    const buildPathSteps = (
      animX: Animated.Value,
      animY: Animated.Value,
      animTilt?: Animated.Value
    ) =>
      route.waypoints.map((wp, idx) => {
        const isLast = idx === route.waypoints.length - 1;
        const easing = isLast ? Easing.out(Easing.cubic) : Easing.inOut(Easing.sin);
        const stepAnims: Animated.CompositeAnimation[] = [
          Animated.timing(animX, {
            toValue: W * wp.x,
            duration: legDuration,
            easing,
            useNativeDriver: true,
          }),
          Animated.timing(animY, {
            toValue: H * wp.y,
            duration: legDuration,
            easing,
            useNativeDriver: true,
          }),
        ];
        if (animTilt) {
          stepAnims.push(
            Animated.timing(animTilt, {
              toValue: wp.tilt,
              duration: legDuration,
              useNativeDriver: true,
            })
          );
        }
        return Animated.parallel(stepAnims);
      });

    const beeFlight = Animated.sequence(buildPathSteps(posX, posY, tilt));
    const dotFlights = dotPairs.map((d) =>
      Animated.sequence([Animated.delay(d.delay), ...buildPathSteps(d.x, d.y)])
    );

    const combinedFlight = Animated.parallel([beeFlight, ...dotFlights]);

    combinedFlight.start(({ finished }) => {
      if (!finished) return;
      hapticSuccess();
      setOpenedId(delivery.id);

      // Immediately pop open the sticky note while bee & trail zoom off
      Animated.parallel([
        Animated.timing(miniNoteOpacity, {
          toValue: 0,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.timing(trailOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(stickyOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(stickyScale, {
          toValue: 1,
          friction: 6,
          tension: 75,
          useNativeDriver: true,
        }),
        Animated.timing(posX, {
          toValue: W * route.exit.x,
          duration: 500,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(posY, {
          toValue: H * route.exit.y,
          duration: 500,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(tilt, {
          toValue: route.exit.tilt,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();
    });

    return () => {
      posX.stopAnimation();
      posY.stopAnimation();
      tilt.stopAnimation();
      miniNoteOpacity.stopAnimation();
      trailOpacity.stopAnimation();
      dot1X.stopAnimation();
      dot1Y.stopAnimation();
      dot2X.stopAnimation();
      dot2Y.stopAnimation();
      dot3X.stopAnimation();
      dot3Y.stopAnimation();
      stickyScale.stopAnimation();
      stickyOpacity.stopAnimation();
      backdropOpacity.stopAnimation();
    };
  }, [
    delivery,
    posX,
    posY,
    tilt,
    miniNoteOpacity,
    trailOpacity,
    dot1X,
    dot1Y,
    dot2X,
    dot2Y,
    dot3X,
    dot3Y,
    stickyScale,
    stickyOpacity,
    backdropOpacity,
  ]);

  const handleDismiss = () => {
    hapticLight();
    Animated.parallel([
      Animated.timing(stickyOpacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setOpenedId(null);
      onComplete();
    });
  };

  if (!delivery) return null;

  const rotate = tilt.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-18deg', '0deg', '18deg'],
  });

  const trailItems = [
    { x: dot1X, y: dot1Y, cfg: TRAIL_DOTS[0] },
    { x: dot2X, y: dot2Y, cfg: TRAIL_DOTS[1] },
    { x: dot3X, y: dot3Y, cfg: TRAIL_DOTS[2] },
  ];

  return (
    <View pointerEvents={isStickyOpen ? 'auto' : 'none'} style={styles.overlay}>
      {/* Soft backdrop once sticky note sticks to screen */}
      <Animated.View
        pointerEvents={isStickyOpen ? 'auto' : 'none'}
        style={[styles.backdrop, { opacity: backdropOpacity }]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={handleDismiss} />
      </Animated.View>

      {/* Opened Sticky Note stuck right on the screen */}
      {isStickyOpen ? (
        <View pointerEvents="box-none" style={styles.stickyCenter}>
          <Animated.View
            style={[
              styles.stickyCard,
              Shadows.card,
              {
                backgroundColor: delivery.paperColor || '#FFF7CC',
                opacity: stickyOpacity,
                transform: [{ scale: stickyScale }, { rotate: '-1.2deg' }],
              },
            ]}
          >
            <View style={styles.tapeOverlay}>
              <TapeStrip />
            </View>

            <View style={styles.stickyHeader}>
              <View style={styles.fromRow}>
                <BeeMark size={20} />
                <Text style={styles.fromLabel}>Note from {delivery.authorName}</Text>
              </View>
              <Pressable onPress={handleDismiss} hitSlop={10} style={styles.closeBtn}>
                <X size={16} color={Colors.inkSecondary} />
              </Pressable>
            </View>

            <Text style={styles.stickyText}>{delivery.noteText}</Text>

            <Pressable
              onPress={handleDismiss}
              style={({ pressed }) => [styles.keepBtn, pressed && styles.pressed]}
            >
              <Text style={styles.keepBtnText}>Keep on Board</Text>
            </Pressable>
          </Animated.View>
        </View>
      ) : null}

      {/* 3-Dot Flight Trail behind the bee */}
      {trailItems.map((dot, idx) => (
        <Animated.View
          key={idx}
          pointerEvents="none"
          style={[
            styles.trailDot,
            {
              width: dot.cfg.size,
              height: dot.cfg.size,
              borderRadius: dot.cfg.size / 2,
              opacity: Animated.multiply(trailOpacity, dot.cfg.opacity),
              transform: [
                { translateX: Animated.add(dot.x, 42) },
                { translateY: Animated.add(dot.y, 46) },
              ],
            },
          ]}
        />
      ))}

      {/* Flying Bee Carrier (2x larger) */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.beeCarrier,
          {
            transform: [{ translateX: posX }, { translateY: posY }, { rotate }],
          },
        ]}
      >
        <BeeMark size={92} />
        <Animated.View
          style={[
            styles.miniNote,
            Shadows.soft,
            {
              backgroundColor: delivery.paperColor || '#FFF7CC',
              opacity: miniNoteOpacity,
            },
          ]}
        >
          <View style={styles.miniNoteLine} />
          <View style={[styles.miniNoteLine, { width: 20 }]} />
        </Animated.View>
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
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(38, 33, 26, 0.26)',
  },
  stickyCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  stickyCard: {
    width: '100%',
    maxWidth: 320,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    paddingTop: Spacing.xl + 4,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    gap: Spacing.lg,
  },
  tapeOverlay: {
    position: 'absolute',
    top: -7,
    alignSelf: 'center',
  },
  stickyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fromRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fromLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.inkSecondary,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
  },
  stickyText: {
    fontSize: 18,
    lineHeight: 27,
    fontWeight: '500',
    color: Colors.ink,
    minHeight: 72,
  },
  keepBtn: {
    backgroundColor: Colors.ink,
    borderRadius: Radius.pill,
    paddingVertical: 11,
    alignItems: 'center',
  },
  keepBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.surface,
  },
  pressed: {
    opacity: 0.86,
  },
  trailDot: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#B6812C',
  },
  beeCarrier: {
    position: 'absolute',
    top: 0,
    left: 0,
    alignItems: 'center',
  },
  miniNote: {
    marginTop: -12,
    width: 40,
    height: 30,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    padding: 6,
    justifyContent: 'center',
    gap: 4,
  },
  miniNoteLine: {
    height: 2.5,
    width: 26,
    borderRadius: 2,
    backgroundColor: Colors.inkSecondary,
    opacity: 0.45,
  },
});
