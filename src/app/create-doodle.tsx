import React, { useRef, useState } from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Check, Eraser, Undo2, X } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { hapticLight, hapticSelection, hapticSuccess } from '../utils/haptics';
import { useYello } from '../context/YelloContext';
import { Colors, Radius, Shadows, Spacing } from '../theme/tokens';
import { DoodleStroke } from '../types/yello';
import { DOODLE_VIEWBOX_H, DOODLE_VIEWBOX_W, pointsToSvgPath } from '../utils/doodleSvg';
import { TapeStrip } from '../components/Motifs';

const BRUSH_SIZES = [
  { id: 'fine', label: 'Fine', width: 2.8 },
  { id: 'med', label: 'Medium', width: 4.8 },
  { id: 'bold', label: 'Bold', width: 8 },
] as const;

const CANVAS_PRESETS = [
  { id: 'standard', label: 'Standard', ratioLabel: '4:3', height: DOODLE_VIEWBOX_H },
  { id: 'square', label: 'Square', ratioLabel: '1:1', height: 300 },
  { id: 'tall', label: 'Tall', ratioLabel: '3:4', height: 400 },
] as const;

export default function CreateDoodleScreen() {
  const router = useRouter();
  const { addBoardItem, session } = useYello();

  const [paperColor, setPaperColor] = useState<string>(Colors.notePapers[0].bg);
  const [inkColor, setInkColor] = useState<string>(Colors.inkPalette[0].hex);
  const [brushWidth, setBrushWidth] = useState<number>(BRUSH_SIZES[1].width);
  const [canvasHeight, setCanvasHeight] = useState<number>(CANVAS_PRESETS[0].height);
  const [strokes, setStrokes] = useState<DoodleStroke[]>([]);
  const [activeStroke, setActiveStroke] = useState<DoodleStroke | null>(null);
  const [pinToWidget, setPinToWidget] = useState(true);
  const [isDrawing, setIsDrawing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const closeModal = () => {
    router.navigate('/');
  };

  const canvasSize = useRef({ width: DOODLE_VIEWBOX_W, height: DOODLE_VIEWBOX_H });

  const handleCanvasLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      canvasSize.current = { width, height };
    }
  };

  const toNormalizedPoint = (e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent;
    const { width, height } = canvasSize.current;
    return {
      x: Math.max(0, Math.min(DOODLE_VIEWBOX_W, (locationX / width) * DOODLE_VIEWBOX_W)),
      y: Math.max(0, Math.min(canvasHeight, (locationY / height) * canvasHeight)),
    };
  };

  const handleTouchStart = (e: GestureResponderEvent) => {
    setIsDrawing(true);
    const point = toNormalizedPoint(e);
    setActiveStroke({
      color: inkColor,
      width: brushWidth,
      points: [point],
    });
  };

  const handleTouchMove = (e: GestureResponderEvent) => {
    const point = toNormalizedPoint(e);
    setActiveStroke((prev) => {
      if (!prev) return null;
      const last = prev.points[prev.points.length - 1];
      const dx = point.x - last.x;
      const dy = point.y - last.y;
      if (dx * dx + dy * dy < 2.2) return prev;
      return { ...prev, points: [...prev.points, point] };
    });
  };

  const handleTouchEnd = () => {
    setIsDrawing(false);
    setActiveStroke((current) => {
      if (current && current.points.length > 0) {
        setStrokes((prev) => [...prev, current]);
      }
      return null;
    });
  };

  const handleUndo = () => {
    hapticSelection();
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    hapticLight();
    setStrokes([]);
    setActiveStroke(null);
  };

  const canPost = strokes.length > 0 && !submitting;

  const handlePost = async () => {
    if (!canPost) return;
    setSubmitting(true);
    hapticSuccess();

    await addBoardItem({
      type: 'doodle',
      paperColor,
      strokes,
      canvasHeight,
      pinToWidget,
    });

    closeModal();
  };

  const allStrokes = activeStroke ? [...strokes, activeStroke] : strokes;

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top Modal Bar */}
      <View style={styles.topBar}>
        <Pressable onPress={closeModal} hitSlop={10} style={styles.iconBtn}>
          <X size={20} color={Colors.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>New Doodle</Text>
        <Pressable
          onPress={handlePost}
          disabled={!canPost}
          style={[styles.postBtn, !canPost && styles.postBtnDisabled]}
        >
          <Check size={16} color={Colors.surface} />
          <Text style={styles.postBtnText}>Send</Text>
        </Pressable>
      </View>

      <ScrollView
        scrollEnabled={!isDrawing}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Doodle Canvas */}
        <View style={[styles.paperCard, Shadows.card, { backgroundColor: paperColor }]}>
          <View style={styles.tapeWrap}>
            <TapeStrip />
          </View>

          <View
            style={[styles.canvasArea, { aspectRatio: DOODLE_VIEWBOX_W / canvasHeight }]}
            onLayout={handleCanvasLayout}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderGrant={handleTouchStart}
            onResponderMove={handleTouchMove}
            onResponderRelease={handleTouchEnd}
            onResponderTerminate={handleTouchEnd}
          >
            <Svg
              width="100%"
              height="100%"
              viewBox={`0 0 ${DOODLE_VIEWBOX_W} ${canvasHeight}`}
              preserveAspectRatio="none"
            >
              {allStrokes.map((stroke, idx) => (
                <Path
                  key={idx}
                  d={pointsToSvgPath(stroke.points)}
                  stroke={stroke.color}
                  strokeWidth={stroke.width}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              ))}
            </Svg>
            {allStrokes.length === 0 ? (
              <View pointerEvents="none" style={styles.canvasHintWrap}>
                <Text style={styles.canvasHint}>
                  Draw something sweet for {session?.partnerNickname ?? 'your partner'}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Canvas Size Presets */}
        <View style={styles.toolsCard}>
          <Text style={styles.toolLabel}>CANVAS SIZE</Text>
          <View style={styles.brushRow}>
            {CANVAS_PRESETS.map((preset) => {
              const active = canvasHeight === preset.height;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => {
                    hapticSelection();
                    setCanvasHeight(preset.height);
                  }}
                  style={[styles.brushChip, active && styles.brushChipActive]}
                >
                  <Text style={[styles.brushLabel, active && styles.brushLabelActive]}>
                    {preset.label} ({preset.ratioLabel})
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Drawing Tools */}
        <View style={styles.toolsCard}>
          <View style={styles.toolRowHeader}>
            <Text style={styles.toolLabel}>INK & BRUSH</Text>
            <View style={styles.editActions}>
              <Pressable
                onPress={handleUndo}
                disabled={strokes.length === 0}
                style={[styles.smallToolBtn, strokes.length === 0 && { opacity: 0.4 }]}
              >
                <Undo2 size={15} color={Colors.ink} />
                <Text style={styles.smallToolText}>Undo</Text>
              </Pressable>
              <Pressable
                onPress={handleClear}
                disabled={strokes.length === 0}
                style={[styles.smallToolBtn, strokes.length === 0 && { opacity: 0.4 }]}
              >
                <Eraser size={15} color={Colors.ink} />
                <Text style={styles.smallToolText}>Clear</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.swatchRow}>
            {Colors.inkPalette.map((swatch) => {
              const selected = inkColor === swatch.hex;
              return (
                <Pressable
                  key={swatch.id}
                  onPress={() => {
                    hapticSelection();
                    setInkColor(swatch.hex);
                  }}
                  style={[styles.inkDotOuter, selected && styles.inkDotOuterSelected]}
                >
                  <View style={[styles.inkDot, { backgroundColor: swatch.hex }]} />
                </Pressable>
              );
            })}
          </View>

          <View style={styles.brushRow}>
            {BRUSH_SIZES.map((b) => {
              const active = brushWidth === b.width;
              return (
                <Pressable
                  key={b.id}
                  onPress={() => setBrushWidth(b.width)}
                  style={[styles.brushChip, active && styles.brushChipActive]}
                >
                  <View
                    style={[
                      styles.brushPreviewDot,
                      { width: b.width + 4, height: b.width + 4 },
                    ]}
                  />
                  <Text style={[styles.brushLabel, active && styles.brushLabelActive]}>
                    {b.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Paper Color Picker */}
        <View style={styles.toolsCard}>
          <Text style={styles.toolLabel}>PAPER TINT</Text>
          <View style={styles.paperRow}>
            {Colors.notePapers.map((p) => {
              const selected = paperColor === p.bg;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => {
                    hapticSelection();
                    setPaperColor(p.bg);
                  }}
                  style={[
                    styles.paperSwatch,
                    { backgroundColor: p.bg, borderColor: selected ? Colors.ink : p.border },
                  ]}
                >
                  <Text style={styles.paperName}>{p.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Pin to Home Screen Widget Toggle */}
        <View style={styles.widgetToggleCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleTitle}>Display on Home Screen Widget</Text>
            <Text style={styles.toggleSub}>
              Updates your partner&apos;s actual home screen with this doodle.
            </Text>
          </View>
          <Switch
            value={pinToWidget}
            onValueChange={setPinToWidget}
            trackColor={{ false: Colors.borderStrong, true: Colors.primary }}
            thumbColor={Colors.surface}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.ink,
  },
  postBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.ink,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
  },
  postBtnDisabled: {
    opacity: 0.35,
  },
  postBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.surface,
  },
  scroll: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  paperCard: {
    borderRadius: Radius.xl,
    padding: Spacing.md,
    paddingTop: Spacing.lg + 4,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  tapeWrap: {
    position: 'absolute',
    top: -6,
    alignSelf: 'center',
  },
  canvasArea: {
    width: '100%',
    aspectRatio: DOODLE_VIEWBOX_W / DOODLE_VIEWBOX_H,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(226, 213, 184, 0.8)',
    overflow: 'hidden',
  },
  canvasHintWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvasHint: {
    fontSize: 13,
    color: Colors.inkMuted,
  },
  toolsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md + 2,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  toolRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toolLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: Colors.inkMuted,
  },
  editActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  smallToolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceTinted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  smallToolText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.ink,
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inkDotOuter: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  inkDotOuterSelected: {
    borderColor: Colors.ink,
  },
  inkDot: {
    width: 26,
    height: 26,
    borderRadius: Radius.pill,
  },
  brushRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  brushChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 8,
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  brushChipActive: {
    backgroundColor: Colors.surfaceWarm,
    borderColor: Colors.primary,
  },
  brushPreviewDot: {
    borderRadius: 99,
    backgroundColor: Colors.ink,
  },
  brushLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
  brushLabelActive: {
    color: Colors.ink,
  },
  paperRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  paperSwatch: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  paperName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.ink,
  },
  widgetToggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md + 2,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.ink,
  },
  toggleSub: {
    fontSize: 12,
    color: Colors.inkSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
});
