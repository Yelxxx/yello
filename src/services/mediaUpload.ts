import { supabase } from './supabase';

/**
 * Pure JS base64 -> Uint8Array decoder (works identically on Hermes Android, iOS, and Web).
 */
function base64ToUint8Array(base64: string): Uint8Array {
  const cleaned = base64.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) {
    lookup[chars.charCodeAt(i)] = i;
  }

  let bufferLength = (cleaned.length * 3) / 4;
  if (cleaned.endsWith('==')) bufferLength -= 2;
  else if (cleaned.endsWith('=')) bufferLength -= 1;

  const bytes = new Uint8Array(bufferLength);
  let p = 0;
  for (let i = 0; i < cleaned.length; i += 4) {
    const encoded1 = lookup[cleaned.charCodeAt(i)];
    const encoded2 = lookup[cleaned.charCodeAt(i + 1)];
    const encoded3 = lookup[cleaned.charCodeAt(i + 2)];
    const encoded4 = lookup[cleaned.charCodeAt(i + 3)];

    bytes[p++] = (encoded1 << 2) | (encoded2 >> 4);
    if (p < bufferLength) bytes[p++] = ((encoded2 & 15) << 4) | (encoded3 >> 2);
    if (p < bufferLength) bytes[p++] = ((encoded3 & 3) << 6) | (encoded4 & 63);
  }
  return bytes;
}

/**
 * Uploads a Polaroid image or Voice Message to the `yello-media` Supabase Storage bucket
 * and returns its public HTTPS URL so both Android, iOS, and Web can load it.
 */
export async function uploadMediaToSupabase(
  localUri: string,
  coupleId: string,
  kind: 'polaroid' | 'voice',
  base64Data?: string
): Promise<string> {
  if (!supabase) return localUri;
  if (/^https?:\/\//i.test(localUri)) return localUri;

  let payload: Uint8Array | ArrayBuffer;

  if (base64Data) {
    payload = base64ToUint8Array(base64Data);
  } else if (localUri.startsWith('data:')) {
    payload = base64ToUint8Array(localUri);
  } else {
    const response = await fetch(localUri);
    payload = await response.arrayBuffer();
  }

  const isAudio = kind === 'voice';
  const ext = isAudio ? 'm4a' : 'jpg';
  const contentType = isAudio ? 'audio/mp4' : 'image/jpeg';
  const filePath = `${coupleId}/${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('yello-media')
    .upload(filePath, payload, {
      contentType,
      upsert: false,
    });

  if (uploadError) {
    console.warn('[Yello upload error]', uploadError.message);
    throw new Error(uploadError.message);
  }

  const { data } = supabase.storage.from('yello-media').getPublicUrl(filePath);
  return data.publicUrl;
}
