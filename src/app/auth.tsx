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
import { ArrowRight } from 'lucide-react-native';
import { hapticLight, hapticSelection } from '../utils/haptics';
import { useYello } from '../context/YelloContext';
import { Colors, Radius, Shadows, Spacing, Typography } from '../theme/tokens';
import { YelloBrandEmblem } from '../components/Motifs';

export default function AuthScreen() {
  const { signUp, signIn, isSupabaseReady } = useYello();

  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    hapticLight();

    const err =
      mode === 'signup'
        ? await signUp(nickname, email, password)
        : await signIn(email, password);

    setSubmitting(false);
    if (err) {
      setErrorMsg(err);
    }
  };

  const toggleMode = (next: 'signup' | 'signin') => {
    hapticSelection();
    setMode(next);
    setErrorMsg(null);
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
          {/* Minimalist Brand Hero */}
          <View style={styles.hero}>
            <YelloBrandEmblem width={108} />
            <Text style={styles.title}>Yello!</Text>
            <Text style={styles.subtitle}>
              A quiet, shared board for two. Send doodles to each other&apos;s home screen, snap
              polaroids, and leave quick voice messages.
            </Text>
          </View>

          {/* Generic Account Card */}
          <View style={[styles.card, Shadows.soft]}>
            <View style={styles.segmentWrap}>
              <Pressable
                onPress={() => toggleMode('signup')}
                style={[styles.segmentBtn, mode === 'signup' && styles.segmentBtnActive]}
              >
                <Text style={[styles.segmentText, mode === 'signup' && styles.segmentTextActive]}>
                  Create Account
                </Text>
              </Pressable>
              <Pressable
                onPress={() => toggleMode('signin')}
                style={[styles.segmentBtn, mode === 'signin' && styles.segmentBtnActive]}
              >
                <Text style={[styles.segmentText, mode === 'signin' && styles.segmentTextActive]}>
                  Sign In
                </Text>
              </Pressable>
            </View>

            <View style={styles.form}>
              {mode === 'signup' ? (
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>DISPLAY NAME</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="What your partner calls you"
                    placeholderTextColor={Colors.inkMuted}
                    value={nickname}
                    onChangeText={setNickname}
                    autoCapitalize="words"
                    maxLength={24}
                  />
                </View>
              ) : null}

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>EMAIL</Text>
                <TextInput
                  style={styles.input}
                  placeholder="you@example.com"
                  placeholderTextColor={Colors.inkMuted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>PASSWORD</Text>
                <TextInput
                  style={styles.input}
                  placeholder="At least 6 characters"
                  placeholderTextColor={Colors.inkMuted}
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                />
              </View>

              {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

              <Pressable
                onPress={handleSubmit}
                disabled={submitting}
                style={({ pressed }) => [
                  styles.submitBtn,
                  pressed && styles.pressed,
                  submitting && { opacity: 0.6 },
                ]}
              >
                <Text style={styles.submitBtnText}>
                  {submitting
                    ? 'Please wait...'
                    : mode === 'signup'
                    ? 'Create Account'
                    : 'Sign In'}
                </Text>
                <ArrowRight size={17} color={Colors.ink} />
              </Pressable>
            </View>
          </View>

          <Text style={styles.footerNote}>
            {isSupabaseReady
              ? 'Connected to Supabase cloud sync.'
              : 'Running in local mode until Supabase keys are configured in .env.'}
          </Text>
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
    gap: Spacing.md,
  },
  title: {
    ...Typography.heroTitle,
    fontSize: 36,
    letterSpacing: -0.9,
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
    gap: Spacing.lg,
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
    alignItems: 'center',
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
  form: {
    gap: Spacing.md,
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
  errorText: {
    fontSize: 12,
    lineHeight: 18,
    color: Colors.terracotta,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    marginTop: 4,
    borderWidth: 1,
    borderColor: Colors.primaryDeep,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.ink,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.99 }],
  },
  footerNote: {
    fontSize: 12,
    color: Colors.inkMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
});
