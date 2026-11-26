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

export interface ProcessedMomentImage {
  blob: Blob;
  fileName: string;
  previewUrl: string;
  sizeKb: number;
}

const DEFAULT_R2_PUBLIC_URL = 'https://pub-65427695b0e5424880c56569c6cf0692.r2.dev';

/**
 * Resolves a stored R2 object key or bare filename into a displayable public URL.
 */
export function resolveAdminMediaUrl(
  folder: string,
  rawKey?: string | null,
): string | null {
  if (!rawKey || rawKey === '1') return null;
  if (/^https?:\/\//i.test(rawKey) || rawKey.startsWith('blob:')) return rawKey;
  const base = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || DEFAULT_R2_PUBLIC_URL).replace(
    /\/+$/,
    '',
  );
  const clean = rawKey.replace(/^\/+/, '');
  if (
    clean.startsWith(`${folder}/`) ||
    clean.startsWith('forms/') ||
    clean.startsWith('scholarship_pdfs/') ||
    clean.startsWith('claim_pdfs/')
  ) {
    return `${base}/${clean}`;
  }
  return `${base}/${folder}/${clean}`;
}

/**
 * Resizes a key moment image in the browser to max 1200px WebP.
 */
export async function processMomentImage(file: File): Promise<ProcessedMomentImage> {
  const imageBitmap = await createImageBitmap(file);
  const randomSuffix = Math.random().toString(36).substring(2, 9);
  const timestamp = Date.now();
  const fileName = `moment_img_${randomSuffix}-${timestamp}.webp`;
  const blob = await resizeImage(imageBitmap, 1200, 0.85);
  const previewUrl = URL.createObjectURL(blob);
  const sizeKb = Math.round(blob.size / 1024);
  return { blob, fileName, previewUrl, sizeKb };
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

  if (presignErr || !presign?.uploadUrl) {
    throw new Error(
      (presign as { error?: string } | null)?.error ||
        presignErr?.message ||
        'Failed to authorize media upload with R2.',
    );
  }

  const putRes = await fetch(presign.uploadUrl as string, {
    method: 'PUT',
    headers: { 'Content-Type': 'image/webp' },
    body: blob,
  });
  if (!putRes.ok) {
    throw new Error(`R2 media upload failed (HTTP ${putRes.status}).`);
  }

  return (presign.key as string | undefined) || fileName;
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

/**
 * Uploads a single processed key moment WebP image to Cloudflare R2 (`moment_imgs/`).
 */
export async function uploadMomentImage(
  processed: ProcessedMomentImage,
): Promise<{ key: string; error?: string }> {
  try {
    const key = await uploadBlobViaR2Presign(
      MEDIA_FOLDERS.moments,
      processed.fileName,
      processed.blob,
    );
    return { key };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Upload failed';
    return { key: processed.fileName, error: message };
  }
}

/**
 * Resizes a campus landmark photo to max 1200px WebP and uploads to Cloudflare R2 (`landmark_imgs/`).
 */
export async function uploadLandmarkImage(file: File): Promise<string> {
  const imageBitmap = await createImageBitmap(file);
  const randomSuffix = Math.random().toString(36).substring(2, 9);
  const fileName = `landmark_img_${randomSuffix}-${Date.now()}.webp`;
  const blob = await resizeImage(imageBitmap, 1200, 0.85);
  return uploadBlobViaR2Presign(MEDIA_FOLDERS.landmarks, fileName, blob);
}

/**
 * Uploads a downloadable blank PDF form template to Cloudflare R2
 * (`scholarship_pdfs/` or `claim_pdfs/` in public `kstu-src-media`).
 */
export async function uploadPdfTemplate(
  folder: 'scholarship_pdfs' | 'claim_pdfs',
  file: File,
): Promise<{ objectKey: string; publicUrl: string | null; error?: string }> {
  const safeName = file.name
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .slice(0, 80);
  const fileName = safeName.toLowerCase().endsWith('.pdf') ? safeName : `${safeName}.pdf`;

  const { data: presign, error: presignErr } = await supabase.functions.invoke<{
    uploadUrl?: string;
    objectKey?: string;
    publicUrl?: string | null;
    error?: string;
  }>('r2-presign-upload', {
    body: {
      folder,
      fileName,
      contentType: 'application/pdf',
      extension: 'pdf',
    },
  });

  if (presignErr || !presign?.uploadUrl || !presign?.objectKey) {
    return {
      objectKey: `${folder}/${fileName}`,
      publicUrl: null,
      error: presign?.error || presignErr?.message || 'Failed to authorize PDF upload',
    };
  }

  const putRes = await fetch(presign.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/pdf' },
    body: file,
  });

  if (!putRes.ok) {
    return {
      objectKey: presign.objectKey,
      publicUrl: null,
      error: `R2 upload failed (HTTP ${putRes.status})`,
    };
  }

  return {
    objectKey: presign.objectKey,
    publicUrl: presign.publicUrl ?? null,
  };
}
