import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Colors } from '../theme/tokens';

const PETAL_COUNT = 12;
const PETAL_ANGLES = Array.from({ length: PETAL_COUNT }, (_, i) => i * (360 / PETAL_COUNT));

interface SunflowerLoaderProps {
  size?: number;
  label?: string;
}

/**
 * Minimalist loading animation where golden sunflower petals bloom outward
 * one-by-one around a warm espresso center disk.
 */
export function SunflowerLoader({ size = 96, label = 'Yello!' }: SunflowerLoaderProps) {
  const [petalAnims] = useState(() => PETAL_ANGLES.map(() => new Animated.Value(0)));
  const [centerScale] = useState(() => new Animated.Value(0.6));

  useEffect(() => {
    const centerPop = Animated.spring(centerScale, {
      toValue: 1,
      friction: 6,
      tension: 80,
      useNativeDriver: true,
    });

    const bloomCycle = Animated.loop(
      Animated.sequence([
        Animated.stagger(
          55,
          petalAnims.map((anim) =>
            Animated.timing(anim, {
              toValue: 1,
              duration: 280,
              easing: Easing.out(Easing.back(1.4)),
              useNativeDriver: true,
            })
          )
        ),
        Animated.delay(340),
        Animated.parallel(
          petalAnims.map((anim) =>
            Animated.timing(anim, {
              toValue: 0.25,
              duration: 320,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            })
          )
        ),
      ])
    );

    centerPop.start();
    bloomCycle.start();

    return () => {
      centerPop.stop();
      bloomCycle.stop();
    };
  }, [petalAnims, centerScale]);

  const petalWidth = size * 0.16;
  const petalHeight = size * 0.32;
  const radius = size * 0.31;

  return (
    <View style={styles.wrap}>
      <View style={[styles.flowerBox, { width: size, height: size }]}>
        {PETAL_ANGLES.map((angle, i) => {
          const rad = ((angle - 90) * Math.PI) / 180;
          const tx = Math.cos(rad) * radius;
          const ty = Math.sin(rad) * radius;

          const scale = petalAnims[i].interpolate({
            inputRange: [0, 1],
            outputRange: [0.1, 1],
          });

          const opacity = petalAnims[i].interpolate({
            inputRange: [0, 0.2, 1],
            outputRange: [0, 0.7, 1],
          });

          return (
            <Animated.View
              key={angle}
              style={[
                styles.petal,
                {
                  width: petalWidth,
                  height: petalHeight,
                  borderRadius: petalWidth,
                  backgroundColor: i % 2 === 0 ? '#F4C430' : '#F9D769',
                  opacity,
                  transform: [
                    { translateX: tx },
                    { translateY: ty },
                    { rotate: `${angle}deg` },
                    { scaleY: scale },
                    { scaleX: scale },
                  ],
                },
              ]}
            />
          );
        })}

        {/* Warm espresso center disk */}
        <Animated.View
          style={[
            styles.centerWrap,
            { transform: [{ scale: centerScale }] },
          ]}
        >
          <Svg width={size * 0.44} height={size * 0.44} viewBox="0 0 44 44">
            <Circle cx={22} cy={22} r={20} fill="#4A3520" />
            <Circle cx={22} cy={22} r={16.5} fill="#5C4228" />
            <Circle cx={17} cy={18} r={1.8} fill="#8C6A47" />
            <Circle cx={27} cy={18} r={1.8} fill="#8C6A47" />
            <Circle cx={22} cy={24} r={1.8} fill="#8C6A47" />
            <Circle cx={18} cy={28} r={1.5} fill="#8C6A47" />
            <Circle cx={26} cy={28} r={1.5} fill="#8C6A47" />
          </Svg>
        </Animated.View>
      </View>

      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  flowerBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  petal: {
    position: 'absolute',
    borderWidth: 0.6,
    borderColor: '#E6B220',
  },
  centerWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: Colors.ink,
  },
});
