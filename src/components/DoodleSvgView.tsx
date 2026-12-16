import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { DoodleStroke } from '../types/yello';
import { DOODLE_VIEWBOX_H, DOODLE_VIEWBOX_W, pointsToSvgPath } from '../utils/doodleSvg';

interface DoodleSvgViewProps {
  strokes: DoodleStroke[];
  backgroundColor?: string;
  height?: number;
  aspectRatio?: number;
  viewBoxWidth?: number;
  viewBoxHeight?: number;
}

export { pointsToSvgPath };

export function DoodleSvgView({
  strokes,
  backgroundColor = 'transparent',
  height,
  aspectRatio,
  viewBoxWidth = DOODLE_VIEWBOX_W,
  viewBoxHeight = DOODLE_VIEWBOX_H,
}: DoodleSvgViewProps) {
  const safeStrokes = Array.isArray(strokes) ? strokes : [];

  return (
    <View
      style={[
        styles.container,
        aspectRatio ? { aspectRatio } : { height: height ?? 176 },
        { backgroundColor },
      ]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
        preserveAspectRatio="xMidYMid meet"
      >
        {safeStrokes.map((stroke, idx) => (
          <Path
            key={`${idx}-${stroke.color}`}
            d={pointsToSvgPath(stroke.points)}
            stroke={stroke.color}
            strokeWidth={stroke.width}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
  },
});
