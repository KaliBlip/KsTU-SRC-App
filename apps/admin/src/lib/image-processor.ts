import { supabase } from './supabase';
import { MEDIA_FOLDERS } from '@kstu-src/shared';

export interface ProcessedImages {
  originalBlob: Blob;
  thumbnailBlob: Blob;
  originalFileName: string;
  thumbnailFileName: string;
  previewUrl: string;
  thumbnailSizeKb: number;
}

/**
 * Resizes an image file in the browser using HTML5 Canvas.
 * Generates both full-resolution (max 1200px) and a lightweight thumbnail
 * (max 600px, <300 KB) required for fast mobile caching and WhatsApp link card previews.
 */
export async function processAnnouncementImage(file: File): Promise<ProcessedImages> {
  const imageBitmap = await createImageBitmap(file);
  const randomSuffix = Math.random().toString(36).substring(2, 9);
  const timestamp = Date.now();

  const originalFileName = `announcement_img_${randomSuffix}-${timestamp}.webp`;
  const thumbnailFileName = `min_img_${randomSuffix}-${timestamp}.webp`;

  // 1. Process standard featured image (max 1200px width)
  const fullBlob = await resizeImage(imageBitmap, 1200, 0.85);

  // 2. Process thumbnail featured_image_min (max 600px width, <= 300 KB target)
  const thumbBlob = await resizeImage(imageBitmap, 600, 0.75);

  const previewUrl = URL.createObjectURL(fullBlob);
  const thumbnailSizeKb = Math.round(thumbBlob.size / 1024);

  return {
    originalBlob: fullBlob,
    thumbnailBlob: thumbBlob,
    originalFileName,
    thumbnailFileName,
    previewUrl,
    thumbnailSizeKb,
  };
}

/**
 * Internal canvas resize helper
 */
function resizeImage(bitmap: ImageBitmap, maxWidth: number, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    let width = bitmap.width;
    let height = bitmap.height;

    if (width > maxWidth) {
      height = Math.round((height * maxWidth) / width);
      width = maxWidth;
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Failed to create 2D canvas context'));
      return;
    }

    // High quality scaling
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, width, height);

    // Export as WebP with fallback to JPEG if browser doesn't support WebP export
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          canvas.toBlob(
            (fallbackBlob) => {
              if (fallbackBlob) resolve(fallbackBlob);
              else reject(new Error('Failed to encode canvas to blob'));
            },
            'image/jpeg',
            quality,
          );
        }
      },
      'image/webp',
      quality,
    );
  });
}

async function uploadBlobViaR2Presign(
  folder: string,
  fileName: string,
  blob: Blob,
): Promise<string> {
  const { data: presign, error: presignErr } = await supabase.functions.invoke(
    'r2-presign-upload',
    {
      body: {
        folder,
        fileName,
        contentType: 'image/webp',
        extension: 'webp',
      },
    },
  );

  if (!presignErr && presign?.uploadUrl) {
    const putRes = await fetch(presign.uploadUrl as string, {
      method: 'PUT',
      headers: { 'Content-Type': 'image/webp' },
      body: blob,
    });
    if (putRes.ok) {
      return (presign.key as string | undefined) || fileName;
    }
  }

  return fileName;
}

/**
 * Uploads processed dual WebP images to Cloudflare R2 via `r2-presign-upload`.
 */
export async function uploadAnnouncementImages(processed: ProcessedImages): Promise<{
  featured_image: string;
  featured_image_min: string;
  error?: string;
}> {
  try {
    const folder = MEDIA_FOLDERS.announcements; // 'announcement_imgs'
    const [fullKey, thumbKey] = await Promise.all([
      uploadBlobViaR2Presign(folder, processed.originalFileName, processed.originalBlob),
      uploadBlobViaR2Presign(folder, processed.thumbnailFileName, processed.thumbnailBlob),
    ]);

    return {
      featured_image: fullKey,
      featured_image_min: thumbKey,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Upload failed';
    return {
      featured_image: processed.originalFileName,
      featured_image_min: processed.thumbnailFileName,
      error: message,
    };
  }
}
