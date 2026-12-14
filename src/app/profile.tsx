import React, { useMemo, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  CalendarDays,
  Camera,
  Mic,
  PenTool,
  Sparkles,
  StickyNote,
  X,
} from 'lucide-react-native';
import { useYello } from '../context/YelloContext';
import { Colors, Radius, Shadows, Spacing, Typography } from '../theme/tokens';
import { BeeMark, SunflowerMark } from '../components/Motifs';
import { hapticLight } from '../utils/haptics';

export default function ProfileScreen() {
  const router = useRouter();
  const { session, items } = useYello();
  const [closing, setClosing] = useState(false);
  const [splashScale] = useState(() => new Animated.Value(0.05));
  const [splashOpacity] = useState(() => new Animated.Value(0));

  const closeModal = () => {
    if (closing) return;
    hapticLight();
    setClosing(true);
    splashScale.setValue(0.05);
    splashOpacity.setValue(0.96);

    Animated.timing(splashScale, {
      toValue: 26,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      router.navigate('/');
    });
  };

  const stats = useMemo(() => {
    let doodles = 0;
    let notes = 0;
    let polaroids = 0;
    let voices = 0;
    let totalVoiceSecs = 0;
    let myCount = 0;
    let partnerCount = 0;
    const uniqueDays = new Set<string>();
    const colorFreq: Record<string, number> = {};

    for (const item of items) {
      if (item.type === 'doodle') doodles += 1;
      else if (item.type === 'note') notes += 1;
      else if (item.type === 'polaroid') polaroids += 1;
      else if (item.type === 'voice') {
        voices += 1;
        totalVoiceSecs += item.durationSeconds ?? 0;
      }

      if (session && item.authorId === session.userId) {
        myCount += 1;
      } else {
        partnerCount += 1;
      }

      const dayKey = new Date(item.createdAt).toISOString().slice(0, 10);
      uniqueDays.add(dayKey);

      if (item.paperColor) {
        colorFreq[item.paperColor] = (colorFreq[item.paperColor] ?? 0) + 1;
      }
    }

    let favoriteColor = Colors.notePapers[0].bg as string;
    let topCount = 0;
    for (const [hex, count] of Object.entries(colorFreq)) {
      if (count > topCount) {
        topCount = count;
        favoriteColor = hex;
      }
    }

    const total = items.length;
    const myPct = total > 0 ? Math.round((myCount / total) * 100) : 50;
    const partnerPct = total > 0 ? 100 - myPct : 50;

    return {
      total,
      doodles,
      notes,
      polaroids,
      voices,
      totalVoiceSecs,
      myCount,
      partnerCount,
      myPct,
      partnerPct,
      activeDays: uniqueDays.size,
      favoriteColor,
    };
  }, [items, session]);

  const myName = session?.nickname ?? 'You';
  const inferredPartnerName = useMemo(
    () => items.find((i) => session && i.authorId !== session.userId)?.authorName ?? null,
    [items, session]
  );
  const partnerName = session?.partnerNickname ?? inferredPartnerName ?? 'Partner';

  return (
    <SafeAreaView style={styles.safe}>
      {/* Modal Header */}
      <View style={styles.topBar}>
        <Pressable onPress={closeModal} hitSlop={10} style={styles.iconBtn}>
          <X size={20} color={Colors.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Profile & Analytics</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* You & Partner Cards */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>COUPLE PROFILE</Text>
          <View style={styles.pairRow}>
            <View style={[styles.personCard, styles.personCardYou, Shadows.soft]}>
              <View style={styles.avatarCircle}>
                <BeeMark size={30} />
              </View>
              <Text style={styles.personRole}>YOU</Text>
              <Text style={styles.personName} numberOfLines={1}>
                {myName}
              </Text>
              <Text style={styles.personSub} numberOfLines={1}>
                {session?.email ?? ''}
              </Text>
            </View>

            <View style={[styles.personCard, Shadows.soft]}>
              <View style={styles.avatarCircle}>
                <SunflowerMark size={30} />
              </View>
              <Text style={styles.personRole}>PARTNER</Text>
              <Text style={styles.personName} numberOfLines={1}>
                {partnerName}
              </Text>
              <Text style={styles.personSub} numberOfLines={1}>
                {session?.inviteCode ? `Code ${session.inviteCode}` : 'Paired'}
              </Text>
            </View>
          </View>
        </View>

        {/* Overview Banner */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>OUR ANALYTICS</Text>
          <View style={[styles.heroStatsCard, Shadows.soft]}>
            <View style={styles.heroStatItem}>
              <Sparkles size={16} color={Colors.primaryDeep} />
              <Text style={styles.heroStatValue}>{stats.total}</Text>
              <Text style={styles.heroStatLabel}>Total Moments</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.heroStatItem}>
              <CalendarDays size={16} color={Colors.primaryDeep} />
              <Text style={styles.heroStatValue}>{stats.activeDays}</Text>
              <Text style={styles.heroStatLabel}>Active Days</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.heroStatItem}>
              <View
                style={[styles.colorDot, { backgroundColor: stats.favoriteColor }]}
              />
              <Text style={styles.heroStatValue}>{stats.totalVoiceSecs}s</Text>
              <Text style={styles.heroStatLabel}>Voice Shared</Text>
            </View>
          </View>
        </View>

        {/* 2x2 Breakdown Grid */}
        <View style={styles.grid}>
          <View style={styles.gridRow}>
            <View style={[styles.statTile, Shadows.soft]}>
              <View style={styles.tileIcon}>
                <PenTool size={16} color={Colors.ink} />
              </View>
              <Text style={styles.tileValue}>{stats.doodles}</Text>
              <Text style={styles.tileLabel}>Doodles</Text>
            </View>

            <View style={[styles.statTile, Shadows.soft]}>
              <View style={styles.tileIcon}>
                <StickyNote size={16} color={Colors.ink} />
              </View>
              <Text style={styles.tileValue}>{stats.notes}</Text>
              <Text style={styles.tileLabel}>Notes Delivered</Text>
            </View>
          </View>

          <View style={styles.gridRow}>
            <View style={[styles.statTile, Shadows.soft]}>
              <View style={styles.tileIcon}>
                <Camera size={16} color={Colors.ink} />
              </View>
              <Text style={styles.tileValue}>{stats.polaroids}</Text>
              <Text style={styles.tileLabel}>Polaroids</Text>
            </View>

            <View style={[styles.statTile, Shadows.soft]}>
              <View style={styles.tileIcon}>
                <Mic size={16} color={Colors.ink} />
              </View>
              <Text style={styles.tileValue}>{stats.voices}</Text>
              <Text style={styles.tileLabel}>Voice Messages</Text>
            </View>
          </View>
        </View>

        {/* Activity Split Bar */}
        <View style={[styles.splitCard, Shadows.soft]}>
          <View style={styles.splitHeader}>
            <Text style={styles.splitTitle}>Activity Balance</Text>
            <Text style={styles.splitSub}>
              {stats.myCount} vs {stats.partnerCount}
            </Text>
          </View>

          <View style={styles.barTrack}>
            <View style={[styles.barYou, { flex: Math.max(1, stats.myPct) }]} />
            <View style={[styles.barPartner, { flex: Math.max(1, stats.partnerPct) }]} />
          </View>

          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: Colors.primary }]} />
              <Text style={styles.legendText}>
                {myName} ({stats.myPct}%)
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#B6812C' }]} />
              <Text style={styles.legendText}>
                {partnerName} ({stats.partnerPct}%)
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Expanding warm yellow splash when exiting Profile */}
      {closing ? (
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
  scroll: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  section: {
    gap: Spacing.sm,
  },
  sectionLabel: {
    ...Typography.label,
    paddingHorizontal: 2,
  },
  pairRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  personCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    gap: 4,
  },
  personCardYou: {
    backgroundColor: Colors.surfaceWarm,
    borderColor: Colors.primarySoft,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  personRole: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: Colors.inkMuted,
  },
  personName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.ink,
  },
  personSub: {
    fontSize: 11,
    color: Colors.inkSecondary,
  },
  heroStatsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  heroStatValue: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.ink,
  },
  heroStatLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.inkSecondary,
  },
  divider: {
    width: 1,
    height: 36,
    backgroundColor: Colors.border,
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  grid: {
    gap: Spacing.sm + 2,
  },
  gridRow: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
  },
  statTile: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md + 2,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  tileIcon: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceTinted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  tileValue: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.ink,
  },
  tileLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.inkSecondary,
  },
  splitCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  splitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  splitTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.ink,
  },
  splitSub: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
  barTrack: {
    flexDirection: 'row',
    height: 10,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    gap: 3,
  },
  barYou: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
  },
  barPartner: {
    backgroundColor: '#B6812C',
    borderRadius: Radius.pill,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 99,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.inkSecondary,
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
    left: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
  },
});
