import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Mic, PenTool, Pin, StickyNote, Trash2, Camera } from 'lucide-react-native';
import { hapticLight, hapticSelection } from '../utils/haptics';
import { BoardItem } from '../types/yello';
import { Colors, Radius, Shadows, Spacing, Typography } from '../theme/tokens';
import { formatRelativeTime } from '../utils/time';
import { DOODLE_VIEWBOX_H, DOODLE_VIEWBOX_W } from '../utils/doodleSvg';
import { DoodleSvgView } from './DoodleSvgView';
import { SunflowerMark, TapeStrip } from './Motifs';
import { VoiceMagnetPlayer } from './VoiceMagnetPlayer';

interface BoardCardProps {
  item: BoardItem;
  onPinToWidget?: (itemId: string) => void;
  onDelete?: (itemId: string) => void;
  compact?: boolean;
}

function getTypeLabel(type: BoardItem['type']): string {
  switch (type) {
    case 'doodle':
      return 'Doodle';
    case 'note':
      return 'Note';
    case 'polaroid':
      return 'Polaroid';
    case 'voice':
      return 'Voice Message';
  }
}

function TypeIcon({ type }: { type: BoardItem['type'] }) {
  const color = Colors.inkSecondary;
  const size = 13;
  switch (type) {
    case 'doodle':
      return <PenTool size={size} color={color} />;
    case 'note':
      return <StickyNote size={size} color={color} />;
    case 'polaroid':
      return <Camera size={size} color={color} />;
    case 'voice':
      return <Mic size={size} color={color} />;
  }
}

export function BoardCard({ item, onPinToWidget, onDelete, compact = false }: BoardCardProps) {
  const canPin = item.type === 'doodle' && Boolean(item.strokes && item.strokes.length > 0);

  const handlePin = () => {
    if (!onPinToWidget || !canPin) return;
    hapticSelection();
    onPinToWidget(item.id);
  };

  const handleDelete = () => {
    if (!onDelete) return;
    hapticLight();
    onDelete(item.id);
  };

  if (item.type === 'polaroid') {
    return (
      <View style={[styles.polaroidFrame, Shadows.card]}>
        <View style={styles.tapeOverlay}>
          <TapeStrip />
        </View>
        <View style={styles.polaroidPhotoBox}>
          {item.mediaUri ? (
            <Image source={{ uri: item.mediaUri }} style={styles.polaroidImage} resizeMode="cover" />
          ) : (
            <View style={styles.polaroidPlaceholder}>
              <SunflowerMark size={44} />
              <Text style={styles.placeholderText}>Captured moment</Text>
            </View>
          )}
        </View>
        {item.caption ? <Text style={styles.polaroidCaption}>{item.caption}</Text> : null}
        <View style={styles.footerRow}>
          <View style={styles.authorPill}>
            <TypeIcon type={item.type} />
            <Text style={styles.authorText}>
              {item.authorName} · {formatRelativeTime(item.createdAt)}
            </Text>
          </View>
          {onDelete ? (
            <Pressable onPress={handleDelete} hitSlop={10} style={styles.iconAction}>
              <Trash2 size={14} color={Colors.inkMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.card, Shadows.soft, { backgroundColor: item.paperColor }]}>
      <View style={styles.topRow}>
        <View style={styles.authorPill}>
          <TypeIcon type={item.type} />
          <Text style={styles.typeTag}>{getTypeLabel(item.type)}</Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.authorText}>{item.authorName}</Text>
        </View>

        <Text style={styles.timeText}>{formatRelativeTime(item.createdAt)}</Text>
      </View>

      {item.type === 'doodle' && item.strokes && item.strokes.length > 0 ? (
        <View style={styles.doodleBox}>
          <DoodleSvgView
            strokes={item.strokes}
            viewBoxHeight={item.canvasHeight ?? DOODLE_VIEWBOX_H}
            aspectRatio={
              compact
                ? Math.max(1, DOODLE_VIEWBOX_W / (item.canvasHeight ?? DOODLE_VIEWBOX_H))
                : DOODLE_VIEWBOX_W / (item.canvasHeight ?? DOODLE_VIEWBOX_H)
            }
          />
        </View>
      ) : null}

      {item.noteText ? (
        <Text
          style={[
            styles.noteText,
            item.type === 'doodle' && styles.doodleCaptionText,
          ]}
        >
          {item.noteText}
        </Text>
      ) : null}

      {item.type === 'voice' ? (
        <View style={styles.voiceBlock}>
          <VoiceMagnetPlayer
            mediaUri={item.mediaUri}
            durationSeconds={item.durationSeconds}
          />
          {item.caption ? <Text style={styles.voiceCaption}>{item.caption}</Text> : null}
        </View>
      ) : null}

      <View style={styles.bottomActions}>
        {canPin && onPinToWidget ? (
          <Pressable
            onPress={handlePin}
            style={[
              styles.pinButton,
              item.pinnedToWidget && styles.pinButtonActive,
            ]}
          >
            <Pin
              size={12}
              color={item.pinnedToWidget ? Colors.ink : Colors.inkSecondary}
            />
            <Text
              style={[
                styles.pinButtonText,
                item.pinnedToWidget && styles.pinButtonTextActive,
              ]}
            >
              {item.pinnedToWidget ? 'Pinned to Home Widget' : 'Pin to Widget'}
            </Text>
          </Pressable>
        ) : (
          <View />
        )}

        {onDelete ? (
          <Pressable onPress={handleDelete} hitSlop={10} style={styles.iconAction}>
            <Trash2 size={14} color={Colors.inkMuted} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  authorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  typeTag: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.ink,
  },
  dot: {
    fontSize: 12,
    color: Colors.inkMuted,
  },
  authorText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.inkSecondary,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.inkMuted,
  },
  doodleBox: {
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(226, 213, 184, 0.65)',
    overflow: 'hidden',
  },
  noteText: {
    ...Typography.body,
    fontSize: 16,
    lineHeight: 24,
    color: Colors.ink,
  },
  doodleCaptionText: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.inkSecondary,
  },
  voiceBlock: {
    gap: Spacing.sm,
  },
  voiceCaption: {
    fontSize: 13,
    color: Colors.inkSecondary,
    lineHeight: 19,
  },
  bottomActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  pinButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pinButtonActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  pinButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
  pinButtonTextActive: {
    color: Colors.ink,
  },
  iconAction: {
    padding: 4,
  },
  polaroidFrame: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    paddingTop: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  tapeOverlay: {
    position: 'absolute',
    top: -6,
    alignSelf: 'center',
    zIndex: 2,
  },
  polaroidPhotoBox: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceTinted,
  },
  polaroidImage: {
    width: '100%',
    height: '100%',
  },
  polaroidPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  placeholderText: {
    fontSize: 13,
    color: Colors.inkSecondary,
    fontWeight: '500',
  },
  polaroidCaption: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.ink,
    lineHeight: 22,
    paddingHorizontal: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
  },
});
