import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Colors } from '../theme/tokens';

interface MotifProps {
  size?: number;
}

/**
 * Minimalist geometric sunflower mark — warm, neat, and genuine.
 */
export function SunflowerMark({ size = 36 }: MotifProps) {
  const petals = Array.from({ length: 12 }, (_, i) => i * 30);

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      {/* Back layer petals */}
      <G>
        {petals.map((angle) => (
          <Ellipse
            key={`outer-${angle}`}
            cx={32}
            cy={13}
            rx={4.6}
            ry={10.5}
            fill={angle % 60 === 0 ? '#F4C430' : '#F8D45C'}
            transform={`rotate(${angle}, 32, 32)`}
          />
        ))}
      </G>

      {/* Center disk */}
      <Circle cx={32} cy={32} r={11.5} fill="#4A3520" />
      <Circle cx={32} cy={32} r={9.2} fill="#5C4228" />

      {/* Subtle seed dots */}
      <Circle cx={28.5} cy={29.5} r={1.1} fill="#8C6A47" />
      <Circle cx={35.5} cy={29.5} r={1.1} fill="#8C6A47" />
      <Circle cx={32} cy={33.5} r={1.1} fill="#8C6A47" />
      <Circle cx={29} cy={35.5} r={1.0} fill="#8C6A47" />
      <Circle cx={35} cy={35.5} r={1.0} fill="#8C6A47" />
    </Svg>
  );
}

/**
 * Minimalist cute bee illustration with delicate wings and neat stripes.
 */
export function BeeMark({ size = 32 }: MotifProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      {/* Back wing */}
      <Ellipse
        cx={27}
        cy={21}
        rx={8.5}
        ry={6.5}
        fill="#FFFFFF"
        fillOpacity={0.92}
        stroke="#DDD2BC"
        strokeWidth={1.6}
        transform="rotate(-24, 27, 21)"
      />
      {/* Front wing */}
      <Ellipse
        cx={36}
        cy={21}
        rx={9}
        ry={6.8}
        fill="#FFFFFF"
        fillOpacity={0.96}
        stroke="#DDD2BC"
        strokeWidth={1.6}
        transform="rotate(20, 36, 21)"
      />

      {/* Tiny antennae */}
      <Path
        d="M44 29 C47 24, 50 23, 52 24"
        stroke="#26211A"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Path
        d="M46 31 C50 28, 53 28, 54.5 29.5"
        stroke="#26211A"
        strokeWidth={1.8}
        strokeLinecap="round"
      />

      {/* Stinger tail */}
      <Path d="M13 38 L17.5 35.8 L17.5 40.2 Z" fill="#26211A" />

      {/* Main body */}
      <Ellipse cx={33} cy={38} rx={16.5} ry={12.5} fill="#F4C430" />

      {/* Clean stripes clipped visually inside oval */}
      <Rect x={24.5} y={26.6} width={4.2} height={22.8} rx={2.1} fill="#26211A" />
      <Rect x={33.2} y={25.8} width={4.2} height={24.4} rx={2.1} fill="#26211A" />

      {/* Minimal cute eye & soft blush */}
      <Circle cx={43.5} cy={36.5} r={1.7} fill="#26211A" />
      <Ellipse cx={42.2} cy={40.2} rx={2.2} ry={1.2} fill="#E9967A" fillOpacity={0.55} />
    </Svg>
  );
}

/**
 * Minimalist, warm YELLO! brand logo:
 * "YELLO!" is cleanly embedded inside a warm sunflower bloom.
 */
export function YelloLogo({ size = 56 }: { size?: number }) {
  const petals = Array.from({ length: 14 }, (_, i) => i * (360 / 14));

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      {/* Sunflower bloom centered at (50, 50) */}
      <G>
        {petals.map((angle, i) => (
          <Ellipse
            key={`petal-${i}`}
            cx={50}
            cy={14}
            rx={6.8}
            ry={16.5}
            fill={i % 2 === 0 ? '#F4C430' : '#F9D769'}
            stroke="#E6B220"
            strokeWidth={0.7}
            transform={`rotate(${angle}, 50, 50)`}
          />
        ))}
      </G>

      {/* Warm espresso center disk with subtle inner rim */}
      <Circle cx={50} cy={50} r={24.5} fill="#4A3520" />
      <Circle cx={50} cy={50} r={21.5} fill="#593F26" stroke="#7A5A3A" strokeWidth={0.9} />

      {/* Embedded "YELLO!" wordmark inside the sunflower center */}
      <SvgText
        x={50}
        y={54}
        textAnchor="middle"
        fill="#FFF9E6"
        fontSize={11.5}
        fontWeight="800"
        letterSpacing={0.6}
      >
        YELLO!
      </SvgText>
    </Svg>
  );
}

/**
 * Paired Sunflower + Bee header emblem with a delicate dotted flight arc.
 */
export function YelloBrandEmblem({ width = 92 }: { width?: number }) {
  const height = Math.round((width / 92) * 44);
  return (
    <Svg width={width} height={height} viewBox="0 0 92 44" fill="none">
      {/* Dotted flight path from sunflower to bee */}
      <Path
        d="M36 28 C44 12, 54 12, 62 20"
        stroke="#D4C29A"
        strokeWidth={1.6}
        strokeDasharray="3 4"
        strokeLinecap="round"
      />
      {/* Left miniature sunflower */}
      <G transform="translate(4, 6) scale(0.55)">
        {Array.from({ length: 12 }, (_, i) => i * 30).map((angle) => (
          <Ellipse
            key={angle}
            cx={32}
            cy={13}
            rx={4.6}
            ry={10.5}
            fill={angle % 60 === 0 ? '#F4C430' : '#F8D45C'}
            transform={`rotate(${angle}, 32, 32)`}
          />
        ))}
        <Circle cx={32} cy={32} r={11} fill="#4A3520" />
      </G>

      {/* Right miniature bee */}
      <G transform="translate(56, 6) scale(0.52)">
        <Ellipse
          cx={27}
          cy={21}
          rx={8.5}
          ry={6.5}
          fill="#FFFFFF"
          stroke="#DDD2BC"
          strokeWidth={2}
          transform="rotate(-24, 27, 21)"
        />
        <Ellipse
          cx={36}
          cy={21}
          rx={9}
          ry={6.8}
          fill="#FFFFFF"
          stroke="#DDD2BC"
          strokeWidth={2}
          transform="rotate(20, 36, 21)"
        />
        <Ellipse cx={33} cy={38} rx={16.5} ry={12.5} fill="#F4C430" />
        <Rect x={24.5} y={26.6} width={4.2} height={22.8} rx={2.1} fill="#26211A" />
        <Rect x={33.2} y={25.8} width={4.2} height={24.4} rx={2.1} fill="#26211A" />
        <Circle cx={43.5} cy={36.5} r={1.8} fill="#26211A" />
      </G>
    </Svg>
  );
}

/**
 * Minimalist translucent masking-tape strip placed cleanly atop sticky notes.
 */
export function TapeStrip({ tint = 'rgba(244, 196, 48, 0.28)' }: { tint?: string }) {
  return <View style={[styles.tape, { backgroundColor: tint }]} />;
}

const styles = StyleSheet.create({
  tape: {
    width: 58,
    height: 14,
    borderRadius: 3,
    alignSelf: 'center',
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
});
