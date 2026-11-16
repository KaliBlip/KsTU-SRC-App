import { StoragePaths } from '@/config/env';

/** Laravel returns index_no as a number (52242620003) — restore the leading zero. */
export function formatIndexNumber(indexNo?: number | string | null): string {
  if (indexNo === null || indexNo === undefined || indexNo === '') return '';
  return String(indexNo).padStart(12, '0');
}

/** Full URL for a user's profile photo, or null if none set. Flutter used '1' as a "no photo" sentinel. */
export function userImageUrl(fileName?: string | null): string | null {
  if (!fileName || fileName === '1') return null;
  return `${StoragePaths.userImages}${fileName}`;
}

export function firstName(fullName?: string | null): string {
  return (fullName ?? '').trim().split(/\s+/)[0] ?? '';
}
