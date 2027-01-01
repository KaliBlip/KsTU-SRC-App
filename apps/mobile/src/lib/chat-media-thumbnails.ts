import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { createVideoPlayer, type VideoThumbnail } from 'expo-video';
import { Platform } from 'react-native';

export interface GeneratedThumbnail {
  uri: string;
  width: number;
  height: number;
}

const THUMB_MAX_WIDTH = 480;
const THUMB_QUALITY = 0.72;

/**
 * Generates a lightweight compressed JPEG thumbnail on the sender's device
 * before uploading a chat photo or video (WhatsApp / iMessage pattern).
 *
 * Returns `null` on web or if extraction fails so media sending is never blocked.
 */
export async function generateChatThumbnail(
  type: 'image' | 'video',
  localUri: string,
): Promise<GeneratedThumbnail | null> {
  if (Platform.OS === 'web' || !localUri) return null;

  if (type === 'image') {
    try {
      const ctx = ImageManipulator.manipulate(localUri);
      const rendered = await ctx.resize({ width: THUMB_MAX_WIDTH }).renderAsync();
      try {
        const saved = await rendered.saveAsync({
          format: SaveFormat.JPEG,
          compress: THUMB_QUALITY,
        });
        return { uri: saved.uri, width: saved.width, height: saved.height };
      } finally {
        rendered.release();
      }
    } catch {
      return null;
    }
  }

  let player: ReturnType<typeof createVideoPlayer> | null = null;
  let firstThumb: VideoThumbnail | null = null;
  try {
    player = createVideoPlayer(localUri);
    const thumbs = await player.generateThumbnailsAsync([0.1]);
    firstThumb = thumbs[0] ?? null;
    if (!firstThumb) return null;

    const ctx = ImageManipulator.manipulate(firstThumb);
    const rendered = await ctx.resize({ width: THUMB_MAX_WIDTH }).renderAsync();
    try {
      const saved = await rendered.saveAsync({
        format: SaveFormat.JPEG,
        compress: THUMB_QUALITY,
      });
      return { uri: saved.uri, width: saved.width, height: saved.height };
    } finally {
      rendered.release();
    }
  } catch {
    return null;
  } finally {
    try {
      firstThumb?.release();
    } catch {
      // Ignore release errors
    }
    try {
      player?.release();
    } catch {
      // Ignore release errors
    }
  }
}
