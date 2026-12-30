import { MEDIA_BASE_URL, StoragePaths } from '@/config/env';

/**
 * Formats a KsTU student index number.
 * In Postgres `index_no` is VARCHAR(20) preserving leading zeroes; legacy
 * numbers are zero-padded to 10 digits if shorter.
 */
export function formatIndexNumber(indexNo?: number | string | null): string {
  if (indexNo === null || indexNo === undefined || indexNo === '') return '';
  if (typeof indexNo === 'string') {
    const trimmed = indexNo.trim();
    if (!trimmed) return '';
    return trimmed.startsWith('0') || trimmed.length >= 10
      ? trimmed
      : trimmed.padStart(10, '0');
  }
  return String(indexNo).padStart(10, '0');
}

function resolveMediaPath(prefixUrl: string, folderName: string, fileName?: string | null): string | null {
  if (!fileName || fileName === '1') return null;
  if (/^https?:\/\//i.test(fileName)) return fileName;
  const clean = fileName.replace(/^\/+/, '');
  if (clean.startsWith(`${folderName}/`)) {
    return `${MEDIA_BASE_URL}/${clean}`;
  }
  return `${prefixUrl}${clean}`;
}

/** Full URL for a user's profile photo, or null if none set. */
export function userImageUrl(fileName?: string | null): string | null {
  return resolveMediaPath(StoragePaths.userImages, 'user_imgs', fileName);
}

/** Full URL for an announcement image, or null if none set. */
export function announcementImageUrl(fileName?: string | null): string | null {
  return resolveMediaPath(
    StoragePaths.announcementImages,
    'announcement_imgs',
    fileName,
  );
}

/** Full URL for a key moment image, or null when text-only (image: null). */
export function momentImageUrl(fileName?: string | null): string | null {
  return resolveMediaPath(StoragePaths.momentImages, 'moment_imgs', fileName);
}

/** Full URL for a campus landmark image, or null if none set. */
export function landmarkImageUrl(fileName?: string | null): string | null {
  return resolveMediaPath(
    StoragePaths.landmarkImages,
    'landmark_imgs',
    fileName,
  );
}

/** Full URL for a chat attachment stored under `chat_media/`. */
export function chatMediaUrl(key?: string | null): string | null {
  return resolveMediaPath(StoragePaths.chatMedia, 'chat_media', key);
}

/** Full URL for a downloadable PDF form under `forms/`, `scholarship_pdfs/`, or `claim_pdfs/`. */
export function formPdfUrl(fileName?: string | null): string | null {
  if (!fileName || fileName === '1') return null;
  if (/^https?:\/\//i.test(fileName)) return fileName;
  const clean = fileName.replace(/^\/+/, '');
  if (
    clean.startsWith('forms/') ||
    clean.startsWith('scholarship_pdfs/') ||
    clean.startsWith('claim_pdfs/')
  ) {
    return `${MEDIA_BASE_URL}/${clean}`;
  }
  return `${StoragePaths.forms}${clean}`;
}

export function firstName(fullName?: string | null): string {
  return (fullName ?? '').trim().split(/\s+/)[0] ?? '';
}

export function formatCompactCount(count?: number | null): string {
  const n = Number(count ?? 0);
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
}

export function formatRelativeDate(isoDate?: string | null): string {
  if (!isoDate) return '';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Date unavailable';
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
