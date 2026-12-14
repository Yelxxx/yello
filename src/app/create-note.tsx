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
import { useRouter } from 'expo-router';
import { Check, X } from 'lucide-react-native';
import { hapticSelection, hapticSuccess } from '../utils/haptics';
import { useYello } from '../context/YelloContext';
import { Colors, Radius, Shadows, Spacing } from '../theme/tokens';
import { BeeMark, TapeStrip } from '../components/Motifs';

export default function CreateNoteScreen() {
  const router = useRouter();
  const { addBoardItem, session } = useYello();

  const [paperColor, setPaperColor] = useState<string>(Colors.notePapers[0].bg);
  const [noteText, setNoteText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const closeModal = () => {
    router.navigate('/');
  };

  const canPost = noteText.trim().length > 0 && !submitting;

  const handlePost = async () => {
    if (!canPost) return;
    setSubmitting(true);
    hapticSuccess();

    await addBoardItem({
      type: 'note',
      paperColor,
      noteText: noteText.trim(),
      pinToWidget: false,
    });

    closeModal();
  };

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
          <Text style={styles.headerTitle}>New Note</Text>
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
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Sticky Note Paper */}
          <View style={[styles.paperCard, Shadows.card, { backgroundColor: paperColor }]}>
            <View style={styles.tapeWrap}>
              <TapeStrip />
            </View>

            <TextInput
              style={styles.noteInput}
              placeholder={`Write a genuine note for ${session?.partnerNickname ?? 'your partner'}...`}
              placeholderTextColor={Colors.inkMuted}
              value={noteText}
              onChangeText={setNoteText}
              multiline
              maxLength={240}
              textAlignVertical="top"
              autoFocus
            />

            <View style={styles.charRow}>
              <Text style={styles.charCount}>{noteText.length} / 240</Text>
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

          {/* Subtle delivery info */}
          <View style={styles.deliveryHintCard}>
            <BeeMark size={24} />
            <Text style={styles.deliveryHintText}>
              A little bee will fly across {session?.partnerNickname ?? 'your partner'}&apos;s screen
              to deliver this note.
            </Text>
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
    paddingBottom: Spacing.xxl,
  },
  paperCard: {
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    paddingTop: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  tapeWrap: {
    position: 'absolute',
    top: -6,
    alignSelf: 'center',
  },
  noteInput: {
    minHeight: 190,
    fontSize: 17,
    lineHeight: 26,
    color: Colors.ink,
  },
  charRow: {
    alignItems: 'flex-end',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(38, 33, 26, 0.08)',
  },
  charCount: {
    fontSize: 11,
    fontWeight: '500',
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
  toolLabel: {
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
  deliveryHintCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surfaceTinted,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  deliveryHintText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.inkSecondary,
  },
});
