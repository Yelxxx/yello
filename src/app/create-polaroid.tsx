import React, { useState } from 'react';
import {
  Alert,
  Image,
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
import * as ImagePicker from 'expo-image-picker';
import { hapticSelection, hapticSuccess } from '../utils/haptics';
import { Camera, Check, Image as ImageIcon, X } from 'lucide-react-native';
import { useYello } from '../context/YelloContext';
import { Colors, Radius, Shadows, Spacing } from '../theme/tokens';
import { SunflowerMark, TapeStrip } from '../components/Motifs';

export default function CreatePolaroidScreen() {
  const router = useRouter();
  const { addBoardItem, session } = useYello();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | undefined>(undefined);
  const [caption, setCaption] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const closeModal = () => {
    router.navigate('/');
  };

  const pickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Needed', 'Allow photo library access to pick a polaroid.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.75,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      hapticSelection();
      setPhotoUri(result.assets[0].uri);
      setPhotoBase64(result.assets[0].base64 ?? undefined);
    }
  };

  const captureFromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Needed', 'Allow camera access to snap a polaroid.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.75,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      hapticSelection();
      setPhotoUri(result.assets[0].uri);
      setPhotoBase64(result.assets[0].base64 ?? undefined);
    }
  };

  const canPost = Boolean(photoUri) && !submitting;

  const handlePost = async () => {
    if (!photoUri || submitting) return;
    setSubmitting(true);
    hapticSuccess();
    await addBoardItem({
      type: 'polaroid',
      paperColor: Colors.surface,
      mediaUri: photoUri,
      mediaBase64: photoBase64,
      caption: caption.trim() || undefined,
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
          <Text style={styles.headerTitle}>New Polaroid</Text>
          <Pressable
            onPress={handlePost}
            disabled={!canPost}
            style={[styles.postBtn, !canPost && styles.postBtnDisabled]}
          >
            <Check size={16} color={Colors.surface} />
            <Text style={styles.postBtnText}>Stick</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Polaroid Frame */}
          <View style={[styles.polaroidFrame, Shadows.card]}>
            <View style={styles.tapeOverlay}>
              <TapeStrip />
            </View>

            <View style={styles.photoBox}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.photo} resizeMode="cover" />
              ) : (
                <View style={styles.placeholder}>
                  <SunflowerMark size={46} />
                  <Text style={styles.placeholderTitle}>Snap a slice of your day</Text>
                  <Text style={styles.placeholderSub}>
                    Coffee, desk view, sunset, or a quick smile for{' '}
                    {session?.partnerNickname ?? 'your partner'}.
                  </Text>
                </View>
              )}
            </View>

            <TextInput
              style={styles.captionInput}
              placeholder="Write a short caption..."
              placeholderTextColor={Colors.inkMuted}
              value={caption}
              onChangeText={setCaption}
              maxLength={100}
            />
          </View>

          {/* Source Buttons */}
          <View style={styles.actionRow}>
            <Pressable
              onPress={captureFromCamera}
              style={({ pressed }) => [
                styles.sourceButton,
                styles.sourcePrimary,
                pressed && styles.pressed,
              ]}
            >
              <Camera size={18} color={Colors.ink} />
              <Text style={styles.sourceText}>Take Photo</Text>
            </Pressable>

            <Pressable
              onPress={pickFromGallery}
              style={({ pressed }) => [styles.sourceButton, pressed && styles.pressed]}
            >
              <ImageIcon size={18} color={Colors.ink} />
              <Text style={styles.sourceText}>From Gallery</Text>
            </Pressable>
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
    gap: Spacing.xl,
  },
  polaroidFrame: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    paddingTop: Spacing.lg + 4,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    gap: Spacing.md,
  },
  tapeOverlay: {
    position: 'absolute',
    top: -6,
    alignSelf: 'center',
  },
  photoBox: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceTinted,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  placeholderTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.ink,
    marginTop: 4,
  },
  placeholderSub: {
    fontSize: 13,
    color: Colors.inkSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  captionInput: {
    fontSize: 15,
    color: Colors.ink,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  sourceButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  sourcePrimary: {
    backgroundColor: Colors.surfaceWarm,
    borderColor: Colors.primary,
  },
  sourceText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.ink,
  },
  pressed: {
    opacity: 0.85,
  },
});
