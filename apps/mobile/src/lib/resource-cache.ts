import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';

import {
  resolveResourceFileUrl,
  type CampusResource,
} from '@/api/resources';

export interface SavedOfflineResource {
  id: number;
  title: string;
  category: CampusResource['category'];
  file_name: string;
  file_size: number;
  mime_type: string;
  course_code: string | null;
  level: string | null;
  academic_year: string | null;
  local_uri: string;
  saved_at: string;
}

const CACHE_DIR_NAME = 'kstu_resources';
const MANIFEST_FILE_NAME = 'manifest.json';

function getCacheDir(): Directory {
  const dir = new Directory(Paths.document, CACHE_DIR_NAME);
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

function getManifestFile(): File {
  return new File(getCacheDir(), MANIFEST_FILE_NAME);
}

function buildLocalFilename(resource: CampusResource): string {
  const ext = resource.file_name.split('.').pop()?.toLowerCase() || 'pdf';
  const safeBase = resource.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 48);
  return `res_${resource.id}_${safeBase || 'document'}.${ext}`;
}

export async function listOfflineResources(): Promise<SavedOfflineResource[]> {
  try {
    const manifest = getManifestFile();
    if (!manifest.exists) return [];
    const raw = await manifest.text();
    const parsed = JSON.parse(raw) as SavedOfflineResource[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => {
      try {
        return new File(item.local_uri).exists;
      } catch {
        return false;
      }
    });
  } catch {
    return [];
  }
}

let manifestQueue: Promise<unknown> = Promise.resolve();

function enqueueManifestMutation<T>(fn: () => Promise<T>): Promise<T> {
  const run = manifestQueue.then(fn, fn);
  manifestQueue = run.catch(() => {});
  return run;
}

async function writeManifest(items: SavedOfflineResource[]): Promise<void> {
  const manifest = getManifestFile();
  manifest.write(JSON.stringify(items));
}

export async function saveResourceOffline(
  resource: CampusResource,
): Promise<SavedOfflineResource> {
  const url = resolveResourceFileUrl(resource.file_key);
  if (!url) {
    throw new Error('Resource file URL is unavailable.');
  }

  const dest = new File(getCacheDir(), buildLocalFilename(resource));
  const downloaded = await File.downloadFileAsync(url, dest, { idempotent: true });

  const entry: SavedOfflineResource = {
    id: resource.id,
    title: resource.title,
    category: resource.category,
    file_name: resource.file_name,
    file_size: resource.file_size,
    mime_type: resource.mime_type || 'application/pdf',
    course_code: resource.course_code,
    level: resource.level,
    academic_year: resource.academic_year,
    local_uri: downloaded.uri,
    saved_at: new Date().toISOString(),
  };

  await enqueueManifestMutation(async () => {
    const existing = await listOfflineResources();
    const next = [entry, ...existing.filter((item) => item.id !== resource.id)];
    await writeManifest(next);
  });
  return entry;
}

export async function removeOfflineResource(id: number): Promise<SavedOfflineResource[]> {
  return enqueueManifestMutation(async () => {
    const existing = await listOfflineResources();
    const target = existing.find((item) => item.id === id);
    if (target) {
      try {
        const f = new File(target.local_uri);
        if (f.exists) f.delete();
      } catch {
        // ignore missing file
      }
    }
    const next = existing.filter((item) => item.id !== id);
    await writeManifest(next);
    return next;
  });
}

export async function openResourceDocument(
  resource: CampusResource,
  offlineEntry?: SavedOfflineResource,
): Promise<void> {
  if (offlineEntry) {
    const f = new File(offlineEntry.local_uri);
    if (f.exists && (await Sharing.isAvailableAsync())) {
      await Sharing.shareAsync(offlineEntry.local_uri, {
        mimeType: offlineEntry.mime_type || 'application/pdf',
        dialogTitle: offlineEntry.title,
      });
      return;
    }
  }

  const url = resolveResourceFileUrl(resource.file_key);
  if (!url) return;
  await WebBrowser.openBrowserAsync(url);
}

export async function openOfflineEntry(entry: SavedOfflineResource): Promise<void> {
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(entry.local_uri, {
      mimeType: entry.mime_type || 'application/pdf',
      dialogTitle: entry.title,
    });
  }
}
