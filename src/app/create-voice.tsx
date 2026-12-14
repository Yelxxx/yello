import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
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
import { useRouter } from 'expo-router';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { hapticMedium, hapticSelection, hapticSuccess } from '../utils/haptics';
import { Check, Mic, RotateCcw, Square, X } from 'lucide-react-native';
import { useYello } from '../context/YelloContext';
import { Colors, Radius, Shadows, Spacing } from '../theme/tokens';
import { formatShortClock } from '../utils/time';
import { BeeMark } from '../components/Motifs';
import { VoiceMagnetPlayer } from '../components/VoiceMagnetPlayer';

const MAX_SECONDS = 30;

export default function CreateVoiceScreen() {
  const router = useRouter();
  const { addBoardItem, session } = useYello();

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [recordedDuration, setRecordedDuration] = useState(0);
  const [caption, setCaption] = useState('');
  const [paperColor, setPaperColor] = useState<string>(Colors.notePapers[2].bg);
  const [submitting, setSubmitting] = useState(false);

  const closeModal = () => {
    router.navigate('/');
  };

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef(0);

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopRecording = useCallback(async () => {
    clearTimer();
    if (!isRecording) return;
    setIsRecording(false);
    try {
      await recorder.stop();
      hapticSuccess();
      setRecordedUri(recorder.uri ?? null);
      setRecordedDuration(Math.max(1, Math.round(elapsedRef.current)));
    } catch {
      Alert.alert('Recording Error', 'Could not finalize the voice note. Please try again.');
    }
  }, [isRecording, recorder]);

  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, []);

  const startRecording = async () => {
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Microphone Permission', 'Allow microphone access to record a voice message.');
      return;
    }

    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });

      setRecordedUri(null);
      setElapsed(0);
      elapsedRef.current = 0;

      await recorder.prepareToRecordAsync();
      recorder.record();
      setIsRecording(true);
      hapticMedium();

      timerRef.current = setInterval(() => {
        elapsedRef.current += 0.1;
        setElapsed(elapsedRef.current);

        if (elapsedRef.current >= MAX_SECONDS) {
          stopRecording();
        }
      }, 100);
    } catch {
      setIsRecording(false);
      Alert.alert('Microphone Unavailable', 'Could not start recording on this device.');
    }
  };

  const handleReRecord = () => {
    hapticSelection();
    setRecordedUri(null);
    setRecordedDuration(0);
    setElapsed(0);
  };

  const handlePost = async () => {
    if (!recordedUri || submitting) return;
    setSubmitting(true);
    hapticSuccess();
    await addBoardItem({
      type: 'voice',
      paperColor,
      mediaUri: recordedUri,
      durationSeconds: recordedDuration,
      caption: caption.trim() || undefined,
      pinToWidget: false,
    });
    closeModal();
  };

  const progressPct = Math.min(100, (elapsed / MAX_SECONDS) * 100);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View style={styles.topBar}>
          <Pressable onPress={closeModal} hitSlop={10} style={styles.iconBtn}>
            <X size={20} color={Colors.ink} />
          </Pressable>
          <Text style={styles.headerTitle}>Voice Message</Text>
          <Pressable
            onPress={handlePost}
            disabled={!recordedUri || isRecording || submitting}
            style={[
              styles.postBtn,
              (!recordedUri || isRecording || submitting) && styles.postBtnDisabled,
            ]}
          >
            <Check size={16} color={Colors.surface} />
            <Text style={styles.postBtnText}>Send</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.stageCard, Shadows.card, { backgroundColor: paperColor }]}>
            <View style={styles.beeHeader}>
              <BeeMark size={30} />
              <Text style={styles.stagePrompt}>
                Say a quick hello to {session?.partnerNickname ?? 'your partner'}
              </Text>
            </View>

            {recordedUri ? (
              <View style={styles.previewWrap}>
                <VoiceMagnetPlayer mediaUri={recordedUri} durationSeconds={recordedDuration} />
                <Pressable onPress={handleReRecord} style={styles.reRecordBtn}>
                  <RotateCcw size={14} color={Colors.inkSecondary} />
                  <Text style={styles.reRecordText}>Record again</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.recordArea}>
                <Text style={styles.timerDisplay}>
                  {formatShortClock(elapsed)} / {formatShortClock(MAX_SECONDS)}
                </Text>

                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
                </View>

                <Pressable
                  onPress={isRecording ? stopRecording : startRecording}
                  style={({ pressed }) => [
                    styles.recordButton,
                    isRecording && styles.recordButtonActive,
                    pressed && styles.pressed,
                  ]}
                >
                  {isRecording ? (
                    <Square size={24} color={Colors.surface} fill={Colors.surface} />
                  ) : (
                    <Mic size={26} color={Colors.ink} />
                  )}
                </Pressable>

                <Text style={styles.recordHint}>
                  {isRecording
                    ? 'Recording... tap to finish early'
                    : 'Tap to record up to 30 seconds'}
                </Text>
              </View>
            )}

            <TextInput
              style={styles.captionInput}
              placeholder="Optional note (e.g., Good luck on your quiz)"
              placeholderTextColor={Colors.inkMuted}
              value={caption}
              onChangeText={setCaption}
              maxLength={80}
            />
          </View>

          <View style={styles.tintCard}>
            <Text style={styles.tintLabel}>CARD TINT</Text>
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
  },
  stageCard: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    gap: Spacing.xl,
  },
  beeHeader: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stagePrompt: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.ink,
    textAlign: 'center',
  },
  recordArea: {
    alignItems: 'center',
    gap: Spacing.md,
  },
  timerDisplay: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(38, 33, 26, 0.1)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.ink,
    borderRadius: Radius.pill,
  },
  recordButton: {
    width: 78,
    height: 78,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 2,
    borderColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  recordButtonActive: {
    backgroundColor: Colors.terracotta,
    borderColor: Colors.terracotta,
  },
  recordHint: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.inkSecondary,
  },
  previewWrap: {
    gap: Spacing.md,
  },
  reRecordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  reRecordText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
  captionInput: {
    backgroundColor: 'rgba(255, 253, 247, 0.72)',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.ink,
  },
  tintCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md + 2,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  tintLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: Colors.inkMuted,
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
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
});
