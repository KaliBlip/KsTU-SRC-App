import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import {
  createVideoPlayer,
  type VideoPlayer,
  type VideoThumbnail,
} from 'expo-video';
import { Platform } from 'react-native';

export interface GeneratedThumbnail {
  uri: string;
  width: number;
  height: number;
}

const THUMB_MAX_WIDTH = 480;
const THUMB_QUALITY = 0.72;

/**
 * Waits until `expo-video`'s underlying AVPlayerItem / ExoPlayer media item is
 * attached and ready so `generateThumbnailsAsync` does not return `[]`.
 */
async function waitForVideoReady(
  player: VideoPlayer,
  timeoutMs = 5000,
): Promise<boolean> {
  if (player.status === 'readyToPlay') return true;
  if (player.status === 'error') return false;

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      sub.remove();
      resolve(ok);
    };

    const timer = setTimeout(() => finish(false), timeoutMs);
    const sub = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay') finish(true);
      else if (status === 'error') finish(false);
    });

    // Re-check in case status transitioned before listener attached
    if (player.status === 'readyToPlay') finish(true);
    else if (player.status === 'error') finish(false);
  });
}

/**
 * Extracts a single VideoThumbnail frame from a local or remote video URL.
 */
export async function extractVideoFrame(
  uri: string,
): Promise<VideoThumbnail | null> {
  if (Platform.OS === 'web' || !uri) return null;
  let player: VideoPlayer | null = null;
  try {
    player = createVideoPlayer(null);
    await player.replaceAsync(uri);
    const ready = await waitForVideoReady(player, 6000);
    if (!ready) return null;

    const thumbs = await player.generateThumbnailsAsync([0]);
    return thumbs[0] ?? null;
  } catch {
    return null;
  } finally {
    try {
      player?.release();
    } catch {
      // Ignore release errors
    }
  }
}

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

  let firstThumb: VideoThumbnail | null = null;
  try {
    firstThumb = await extractVideoFrame(localUri);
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
  }
}
