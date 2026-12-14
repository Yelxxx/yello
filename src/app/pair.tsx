import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, KeyRound, LogOut, PlusCircle } from 'lucide-react-native';
import { hapticLight } from '../utils/haptics';
import { useYello } from '../context/YelloContext';
import { Colors, Radius, Shadows, Spacing, Typography } from '../theme/tokens';
import { SunflowerMark } from '../components/Motifs';

export default function PairScreen() {
  const { session, createCoupleBoard, joinCoupleBoard, signOut } = useYello();

  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [inviteCode, setInviteCode] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleContinue = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    hapticLight();

    const err =
      tab === 'create'
        ? await createCoupleBoard(partnerName)
        : await joinCoupleBoard(inviteCode, partnerName);

    setSubmitting(false);
    if (err) {
      setErrorMsg(err);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.hero}>
            <View style={styles.iconRing}>
              <SunflowerMark size={38} />
            </View>
            <Text style={styles.title}>Pair your board</Text>
            <Text style={styles.subtitle}>
              Welcome, {session?.nickname ?? 'there'}. Start a private Yello! board or join your
              partner using their invite code.
            </Text>
          </View>

          <View style={[styles.card, Shadows.soft]}>
            <View style={styles.segmentWrap}>
              <Pressable
                onPress={() => {
                  setTab('create');
                  setErrorMsg(null);
                }}
                style={[styles.segmentBtn, tab === 'create' && styles.segmentBtnActive]}
              >
                <PlusCircle size={14} color={tab === 'create' ? Colors.ink : Colors.inkSecondary} />
                <Text style={[styles.segmentText, tab === 'create' && styles.segmentTextActive]}>
                  Create Board
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setTab('join');
                  setErrorMsg(null);
                }}
                style={[styles.segmentBtn, tab === 'join' && styles.segmentBtnActive]}
              >
                <KeyRound size={14} color={tab === 'join' ? Colors.ink : Colors.inkSecondary} />
                <Text style={[styles.segmentText, tab === 'join' && styles.segmentTextActive]}>
                  Join Partner
                </Text>
              </Pressable>
            </View>

            {tab === 'join' ? (
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>PARTNER INVITE CODE</Text>
                <TextInput
                  style={[styles.input, styles.codeInput]}
                  placeholder="6-CHARACTER CODE"
                  placeholderTextColor={Colors.inkMuted}
                  autoCapitalize="characters"
                  maxLength={8}
                  value={inviteCode}
                  onChangeText={(t) => setInviteCode(t.toUpperCase())}
                />
              </View>
            ) : (
              <Text style={styles.helperCopy}>
                We will generate a private 6-character invite code you can send to your partner
                anytime from the Space tab.
              </Text>
            )}

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>PARTNER&apos;S NAME (OPTIONAL)</Text>
              <TextInput
                style={styles.input}
                placeholder="Display name on your shared board"
                placeholderTextColor={Colors.inkMuted}
                autoCapitalize="words"
                maxLength={24}
                value={partnerName}
                onChangeText={setPartnerName}
              />
            </View>

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

            <Pressable
              onPress={handleContinue}
              disabled={submitting}
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && styles.pressed,
                submitting && { opacity: 0.6 },
              ]}
            >
              <Text style={styles.primaryBtnText}>
                {submitting
                  ? 'Setting up...'
                  : tab === 'create'
                  ? 'Create Private Board'
                  : 'Connect to Board'}
              </Text>
              <ArrowRight size={17} color={Colors.ink} />
            </Pressable>
          </View>

          <Pressable onPress={signOut} style={styles.signOutBtn}>
            <LogOut size={14} color={Colors.inkSecondary} />
            <Text style={styles.signOutText}>Use a different account</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxl,
    gap: Spacing.xl,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.sm + 2,
  },
  iconRing: {
    width: 64,
    height: 64,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceWarm,
    borderWidth: 1,
    borderColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    ...Typography.heroTitle,
    fontSize: 28,
  },
  subtitle: {
    ...Typography.body,
    textAlign: 'center',
    color: Colors.inkSecondary,
    maxWidth: 310,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md + 2,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceTinted,
    padding: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: Radius.pill,
  },
  segmentBtnActive: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
  segmentTextActive: {
    color: Colors.ink,
  },
  helperCopy: {
    fontSize: 13,
    lineHeight: 20,
    color: Colors.inkSecondary,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    ...Typography.label,
    paddingLeft: 2,
  },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    fontSize: 14,
    color: Colors.ink,
  },
  codeInput: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 2.5,
  },
  errorText: {
    fontSize: 12,
    color: Colors.terracotta,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.primaryDeep,
    marginTop: 4,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.ink,
  },
  pressed: {
    opacity: 0.86,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  signOutText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
});
