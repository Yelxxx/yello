import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowUpRight } from 'lucide-react-native';
import { BoardItem } from '../types/yello';
import { Colors, Radius, Shadows, Spacing } from '../theme/tokens';
import { DOODLE_VIEWBOX_H, DOODLE_VIEWBOX_W } from '../utils/doodleSvg';
import { formatRelativeTime } from '../utils/time';
import { DoodleSvgView } from './DoodleSvgView';
import { SunflowerMark } from './Motifs';

interface HomeWidgetPreviewProps {
  item: BoardItem | null;
  onPressCreate: () => void;
}

/**
 * Mirrors the exact real Android & iOS Home Screen Widget layout:
 * same 300:220 aspect ratio as the in-app drawing canvas, displaying ONLY the doodle
 * plus a neat subtle author tag along the bottom.
 */
export function HomeWidgetPreview({ item, onPressCreate }: HomeWidgetPreviewProps) {
  const hasDoodle = Boolean(
    item && item.type === 'doodle' && item.strokes && item.strokes.length > 0
  );

  return (
    <View style={styles.wrapper}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>HOME SCREEN WIDGET</Text>
        <Pressable onPress={onPressCreate} style={styles.updateLink}>
          <Text style={styles.updateLinkText}>Draw new</Text>
          <ArrowUpRight size={13} color={Colors.primaryDeep} />
        </Pressable>
      </View>

      <View
        style={[
          styles.widgetCard,
          Shadows.card,
          { backgroundColor: item?.paperColor ?? '#FFF7CC' },
        ]}
      >
        <View style={styles.canvasFrame}>
          {hasDoodle && item?.strokes ? (
            <DoodleSvgView
              strokes={item.strokes}
              viewBoxHeight={item.canvasHeight ?? DOODLE_VIEWBOX_H}
              aspectRatio={DOODLE_VIEWBOX_W / DOODLE_VIEWBOX_H}
            />
          ) : (
            <View style={styles.emptyCanvas}>
              <SunflowerMark size={32} />
              <Text style={styles.emptyText}>
                Draw a doodle to display on your home screen.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.widgetFooter}>
          <Text style={styles.footerAuthor}>
            {hasDoodle && item
              ? `From ${item.authorName} · ${formatRelativeTime(item.createdAt)}`
              : 'Waiting for a doodle'}
          </Text>
          <Text style={styles.footerBrand}>Yello!</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.0,
    color: Colors.inkMuted,
  },
  updateLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  updateLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primaryDeep,
  },
  widgetCard: {
    borderRadius: Radius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    gap: Spacing.sm,
  },
  canvasFrame: {
    width: '100%',
    aspectRatio: DOODLE_VIEWBOX_W / DOODLE_VIEWBOX_H,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(226, 213, 184, 0.65)',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  emptyCanvas: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.inkSecondary,
    textAlign: 'center',
  },
  widgetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingTop: 2,
  },
  footerAuthor: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
  footerBrand: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.ink,
  },
});
