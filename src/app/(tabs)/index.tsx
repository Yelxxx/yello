import React, { useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Camera, Mic, PenTool, StickyNote } from 'lucide-react-native';
import { hapticLight } from '../../utils/haptics';
import { useYello } from '../../context/YelloContext';
import { usePartnerPresence } from '../../hooks/usePartnerPresence';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../theme/tokens';
import { BeeMark, SunflowerMark } from '../../components/Motifs';
import { BeeDeliveryOverlay } from '../../components/BeeDeliveryOverlay';
import { BeeBuzzCard } from '../../components/BeeBuzzCard';
import { BoardCard } from '../../components/BoardCard';

export default function BoardScreen() {
  const router = useRouter();
  const {
    session,
    items,
    pendingBeeDelivery,
    clearPendingBeeDelivery,
    pinItemToWidget,
    deleteItem,
  } = useYello();
  const { partnerPresence, sendBeeBuzz } = usePartnerPresence();

  const partnerName =
    session?.partnerNickname ??
    items.find((i) => session && i.authorId !== session.userId)?.authorName ??
    'Partner';

  const [splashVisible, setSplashVisible] = useState(false);
  const [splashScale] = useState(() => new Animated.Value(0.05));
  const [splashOpacity] = useState(() => new Animated.Value(0));

  const openProfileWithYellowSplash = () => {
    hapticLight();
    setSplashVisible(true);
    splashScale.setValue(0.05);
    splashOpacity.setValue(0.96);

    Animated.timing(splashScale, {
      toValue: 26,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      router.push('/profile');
      Animated.timing(splashOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setSplashVisible(false);
      });
    });
  };

  const openCreator = (
    path: '/create-doodle' | '/create-note' | '/create-polaroid' | '/create-voice'
  ) => {
    hapticLight();
    router.push(path);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Minimalist Brand Header (Original sunflower logo + Yello!, no redundant subtitle) */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.brandLogoBadge}>
              <SunflowerMark size={26} />
            </View>
            <Text style={styles.brandTitle}>Yello!</Text>
          </View>

          <Pressable
            onPress={openProfileWithYellowSplash}
            style={({ pressed }) => [styles.partnerPill, pressed && styles.pressed]}
          >
            <BeeMark size={18} />
            <Text style={styles.partnerPillText}>{session?.nickname ?? 'You'}</Text>
          </Pressable>
        </View>

        {/* Thinking of You Bee Buzz Card */}
        <BeeBuzzCard
          partnerName={partnerName}
          isOnline={partnerPresence.isOnline}
          lastSeenAt={partnerPresence.lastSeenAt}
          timezone={partnerPresence.timezone}
          onSendBuzz={sendBeeBuzz}
        />

        {/* Quick Send Dock (2x2 Grid: Doodle, Note, Polaroid, Voice Message) */}
        <View style={styles.dockSection}>
          <Text style={styles.sectionLabel}>LEAVE SOMETHING QUICK</Text>
          <View style={styles.dockGrid}>
            <View style={styles.dockRow}>
              <Pressable
                onPress={() => openCreator('/create-doodle')}
                style={({ pressed }) => [
                  styles.dockButton,
                  styles.dockButtonPrimary,
                  Shadows.soft,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.dockIconWrapPrimary}>
                  <PenTool size={18} color={Colors.ink} />
                </View>
                <Text style={styles.dockTitle}>Doodle</Text>
                <Text style={styles.dockHint}>Draw freely</Text>
              </Pressable>

              <Pressable
                onPress={() => openCreator('/create-note')}
                style={({ pressed }) => [
                  styles.dockButton,
                  Shadows.soft,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.dockIconWrap}>
                  <StickyNote size={18} color={Colors.ink} />
                </View>
                <Text style={styles.dockTitle}>Note</Text>
                <Text style={styles.dockHint}>Bee delivery</Text>
              </Pressable>
            </View>

            <View style={styles.dockRow}>
              <Pressable
                onPress={() => openCreator('/create-polaroid')}
                style={({ pressed }) => [
                  styles.dockButton,
                  Shadows.soft,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.dockIconWrap}>
                  <Camera size={18} color={Colors.ink} />
                </View>
                <Text style={styles.dockTitle}>Polaroid</Text>
                <Text style={styles.dockHint}>Photo snap</Text>
              </Pressable>

              <Pressable
                onPress={() => openCreator('/create-voice')}
                style={({ pressed }) => [
                  styles.dockButton,
                  Shadows.soft,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.dockIconWrap}>
                  <Mic size={18} color={Colors.ink} />
                </View>
                <Text style={styles.dockTitle}>Voice Message</Text>
                <Text style={styles.dockHint}>Up to 30s</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Shared Board Feed */}
        <View style={styles.feedSection}>
          <View style={styles.feedHeader}>
            <Text style={styles.sectionLabel}>RECENT ON YOUR BOARD</Text>
            <Text style={styles.countText}>{items.length} items</Text>
          </View>

          {items.length === 0 ? (
            <View style={styles.emptyCard}>
              <SunflowerMark size={38} />
              <Text style={styles.emptyTitle}>Your board is quiet right now</Text>
              <Text style={styles.emptySub}>
                Drop a doodle, polaroid, or voice message for{' '}
                {session?.partnerNickname ?? 'your partner'}.
              </Text>
            </View>
          ) : (
            <View style={styles.feedList}>
              {items.slice(0, 8).map((item) => (
                <BoardCard
                  key={item.id}
                  item={item}
                  onPinToWidget={pinItemToWidget}
                  onDelete={deleteItem}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <BeeDeliveryOverlay
        delivery={pendingBeeDelivery}
        onComplete={clearPendingBeeDelivery}
      />

      {/* Expanding warm yellow splash when opening Profile */}
      {splashVisible ? (
        <View pointerEvents="none" style={styles.splashOverlay}>
          <Animated.View
            style={[
              styles.splashCircle,
              {
                opacity: splashOpacity,
                transform: [{ scale: splashScale }],
              },
            ]}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 110,
    gap: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  brandLogoBadge: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceWarm,
    borderWidth: 1,
    borderColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    ...Typography.screenTitle,
    fontSize: 22,
    lineHeight: 25,
  },
  brandSub: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.inkSecondary,
  },
  partnerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  partnerPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.ink,
  },
  dockSection: {
    gap: Spacing.sm,
  },
  sectionLabel: {
    ...Typography.label,
    paddingHorizontal: 2,
  },
  dockGrid: {
    gap: Spacing.sm + 2,
  },
  dockRow: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
  },
  dockButton: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md + 2,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'flex-start',
    gap: 5,
  },
  dockButtonPrimary: {
    backgroundColor: Colors.surfaceWarm,
    borderColor: Colors.primary,
  },
  dockIconWrap: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceTinted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  dockIconWrapPrimary: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  dockTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.ink,
  },
  dockHint: {
    fontSize: 11,
    color: Colors.inkSecondary,
  },
  feedSection: {
    gap: Spacing.md,
  },
  feedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.inkMuted,
  },
  feedList: {
    gap: Spacing.md + 2,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.xxl,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.ink,
    marginTop: 4,
  },
  emptySub: {
    fontSize: 13,
    lineHeight: 20,
    color: Colors.inkSecondary,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.98 }],
  },
  splashOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 120,
    overflow: 'hidden',
  },
  splashCircle: {
    position: 'absolute',
    top: 44,
    right: 28,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
  },
});
