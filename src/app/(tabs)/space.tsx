import React, { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Bell, Cloud, KeyRound, LogOut, Pin, Send, Smartphone } from 'lucide-react-native';
import { hapticLight, hapticSelection } from '../../utils/haptics';
import { useYello } from '../../context/YelloContext';
import { requestNotificationPermission } from '../../services/notifications';
import { subscribeToWebPush } from '../../services/webPush';
import { requestPinAndroidWidget } from '../../services/widgetSync';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../theme/tokens';
import { BeeMark, SunflowerMark } from '../../components/Motifs';

export default function SpaceScreen() {
  const router = useRouter();
  const {
    session,
    items,
    isSupabaseReady,
    updatePartnerNicknameLocal,
    previewReceiverBeeDelivery,
    signOut,
  } = useYello();

  const [partnerDraft, setPartnerDraft] = useState(session?.partnerNickname ?? '');
  const [notifStatus, setNotifStatus] = useState<string | null>(null);
  const [widgetStatus, setWidgetStatus] = useState<string | null>(null);

  const coupleTitle = session?.partnerNickname
    ? `${session.nickname} & ${session.partnerNickname}`
    : session?.nickname ?? 'Your Space';

  const handleSavePartnerName = async () => {
    hapticSelection();
    await updatePartnerNicknameLocal(partnerDraft);
    Alert.alert('Saved', 'Partner display name updated.');
  };

  const handlePinWidget = async () => {
    hapticLight();
    const result = await requestPinAndroidWidget();
    if (result === 'pinned') {
      setWidgetStatus('Widget pin request sent to your Android home screen.');
    } else if (result === 'expo-go') {
      setWidgetStatus(
        'Expo Go does not support native OS widgets. Build the preview APK with EAS Build to add the live doodle widget to your Android home screen.'
      );
    } else {
      setWidgetStatus(
        'Long-press your home screen, open Widgets, and add Yello! to pin the doodle canvas.'
      );
    }
  };

  const handleEnableNotifications = async () => {
    hapticLight();
    if (Platform.OS === 'web') {
      if (!session?.userId) return;
      const msg = await subscribeToWebPush(session.userId);
      setNotifStatus(msg);
      return;
    }
    const granted = await requestNotificationPermission();
    setNotifStatus(granted ? 'Notifications enabled on this device.' : 'Permission not granted.');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Space</Text>
          <Text style={styles.subtitle}>Pairing code, Android/iOS widget, and cloud sync.</Text>
        </View>

        {/* Couple Card */}
        <View style={[styles.coupleCard, Shadows.soft]}>
          <View style={styles.coupleTop}>
            <View style={styles.avatarRow}>
              <View style={styles.avatar}>
                <BeeMark size={26} />
              </View>
              <View style={[styles.avatar, styles.avatarOverlap]}>
                <SunflowerMark size={26} />
              </View>
            </View>
            <View style={styles.coupleTextCol}>
              <Text style={styles.coupleNames}>{coupleTitle}</Text>
              <Text style={styles.coupleMeta}>
                {session?.email} · {items.length} saved memories
              </Text>
            </View>
          </View>
        </View>

        {/* Private Invite Code */}
        <View style={[styles.card, Shadows.soft]}>
          <View style={styles.cardHeaderRow}>
            <KeyRound size={16} color={Colors.inkSecondary} />
            <Text style={styles.cardTitle}>Private Invite Code</Text>
          </View>
          <Text style={styles.cardBody}>
            Share this code with your partner so only the two of you connect to this board.
          </Text>
          <View style={styles.codeBadge}>
            <Text style={styles.codeBadgeText}>{session?.inviteCode ?? '------'}</Text>
          </View>

          {!isSupabaseReady ? (
            <View style={styles.partnerRow}>
              <TextInput
                style={styles.partnerInput}
                placeholder="Partner's display name"
                placeholderTextColor={Colors.inkMuted}
                value={partnerDraft}
                onChangeText={setPartnerDraft}
                maxLength={24}
              />
              <Pressable onPress={handleSavePartnerName} style={styles.saveBtn}>
                <Text style={styles.saveBtnText}>Save</Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* Real Android / iOS Home Screen Widget */}
        <View style={[styles.card, Shadows.soft]}>
          <View style={styles.cardHeaderRow}>
            <Smartphone size={16} color={Colors.inkSecondary} />
            <Text style={styles.cardTitle}>Home Screen Doodle Widget</Text>
          </View>
          <Text style={styles.cardBody}>
            Displays your partner&apos;s latest doodle directly on your actual home screen in
            realtime without opening the app.
          </Text>

          {Platform.OS === 'android' ? (
            <Pressable
              onPress={handlePinWidget}
              style={({ pressed }) => [styles.primaryOutlineAction, pressed && styles.pressed]}
            >
              <Pin size={15} color={Colors.ink} />
              <Text style={styles.outlineActionText}>Pin Widget to Android Home Screen</Text>
            </Pressable>
          ) : (
            <View style={styles.platformNote}>
              <Text style={styles.platformLine}>
                On iOS, long-press your home screen, tap Add (+), and choose Yello! once installed
                via EAS Build / TestFlight.
              </Text>
            </View>
          )}

          {widgetStatus ? <Text style={styles.hintText}>{widgetStatus}</Text> : null}
        </View>

        {/* Notifications & Sync Status */}
        <View style={[styles.card, Shadows.soft]}>
          <View style={styles.cardHeaderRow}>
            <Cloud size={16} color={Colors.inkSecondary} />
            <Text style={styles.cardTitle}>Sync & Background Push</Text>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Backend Mode</Text>
            <View style={[styles.badge, isSupabaseReady && styles.badgeGreen]}>
              <Text style={styles.badgeText}>
                {isSupabaseReady ? 'Supabase Live' : 'Local Mode'}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={handleEnableNotifications}
            style={({ pressed }) => [styles.outlineAction, pressed && styles.pressed]}
          >
            <Bell size={15} color={Colors.ink} />
            <Text style={styles.outlineActionText}>Enable Background Notifications</Text>
          </Pressable>
          {notifStatus ? <Text style={styles.hintText}>{notifStatus}</Text> : null}

          {!isSupabaseReady ? (
            <Pressable
              onPress={() => {
                hapticLight();
                router.navigate('/');
                setTimeout(() => previewReceiverBeeDelivery(), 180);
              }}
              style={({ pressed }) => [styles.outlineAction, pressed && styles.pressed]}
            >
              <Send size={14} color={Colors.ink} />
              <Text style={styles.outlineActionText}>Preview Receiver Bee Delivery</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Sign Out */}
        <Pressable
          onPress={signOut}
          style={({ pressed }) => [styles.subtleRow, pressed && styles.pressed]}
        >
          <LogOut size={15} color={Colors.terracotta} />
          <Text style={[styles.subtleRowText, { color: Colors.terracotta }]}>Sign out</Text>
        </Pressable>
      </ScrollView>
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
    gap: Spacing.lg,
  },
  header: {
    gap: 2,
  },
  title: {
    ...Typography.screenTitle,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.inkSecondary,
  },
  coupleCard: {
    backgroundColor: Colors.surfaceWarm,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.primarySoft,
  },
  coupleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOverlap: {
    marginLeft: -12,
  },
  coupleTextCol: {
    flex: 1,
  },
  coupleNames: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.ink,
  },
  coupleMeta: {
    fontSize: 12,
    color: Colors.inkSecondary,
    marginTop: 2,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm + 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    ...Typography.cardTitle,
  },
  cardBody: {
    fontSize: 13,
    lineHeight: 20,
    color: Colors.inkSecondary,
  },
  codeBadge: {
    backgroundColor: Colors.surfaceTinted,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  codeBadgeText: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 3,
    color: Colors.ink,
  },
  partnerRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 4,
  },
  partnerInput: {
    flex: 1,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.ink,
  },
  saveBtn: {
    backgroundColor: Colors.ink,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: Colors.surface,
    fontSize: 13,
    fontWeight: '600',
  },
  platformNote: {
    backgroundColor: Colors.surfaceTinted,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  platformLine: {
    fontSize: 12,
    lineHeight: 18,
    color: Colors.inkSecondary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.inkSecondary,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceWarm,
    borderWidth: 1,
    borderColor: Colors.primarySoft,
  },
  badgeGreen: {
    backgroundColor: Colors.sageSoft,
    borderColor: Colors.sage,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.ink,
  },
  primaryOutlineAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceWarm,
    marginTop: 4,
  },
  outlineAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.background,
    marginTop: 4,
  },
  outlineActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.ink,
  },
  hintText: {
    fontSize: 12,
    lineHeight: 18,
    color: Colors.inkSecondary,
  },
  subtleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  subtleRowText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
  pressed: {
    opacity: 0.85,
  },
});
