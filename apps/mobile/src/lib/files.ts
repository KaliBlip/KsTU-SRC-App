import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export type PickedDocument = {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
};

export type MultipartSubmissionMeta = {
  fields: Record<string, string | number | boolean>;
  documents: { documentType: string; file: PickedDocument }[];
};

export type SubmissionFormData = FormData & {
  _submissionMeta?: MultipartSubmissionMeta;
};

/** Accepts real calendar dates only; empty optional dates are valid. */
export function isValidOptionalDate(value: string): boolean {
  const date = value.trim();
  if (!date) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [year, month, day] = date.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

/**
 * Downloads a PDF to the app's cache directory and opens the native share sheet.
 * Avoids Android 10+ scoped-storage failures (Flutter B-14).
 */
export async function downloadAndSharePdf(url: string, rawTitle: string) {
  const safeName =
    rawTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'kstu_src_form';
  const destination = new File(Paths.cache, `${safeName}.pdf`);
  const downloaded = await File.downloadFileAsync(url, destination, {
    idempotent: true,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(downloaded.uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Open ${rawTitle}`,
    });
  }
}

export async function pickApplicationDocument(): Promise<PickedDocument | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/jpeg', 'image/png'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets?.[0]) {
    return null;
  }

  const asset = result.assets[0];
  return {
    uri: asset.uri,
    name: asset.name,
    mimeType: asset.mimeType ?? 'application/pdf',
    size: asset.size,
  };
}

/** Formats UPPER_SNAKE_CASE document codes safely (fixes Flutter B-29). */
export function formatDocumentTypeLabel(code: string): string {
  return code
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function buildMultipartSubmission(
  fields: Record<string, string | number | boolean>,
  documents: { documentType: string; file: PickedDocument }[],
): SubmissionFormData {
  const form = new FormData() as SubmissionFormData;
  Object.entries(fields).forEach(([key, val]) => {
    const normalized = typeof val === 'boolean' ? (val ? '1' : '0') : String(val);
    form.append(key, normalized);
  });

  documents.forEach((doc, index) => {
    form.append(`documents[${index}][file]`, {
      uri: doc.file.uri,
      name: doc.file.name,
      type: doc.file.mimeType,
    } as unknown as Blob);
    form.append(`documents[${index}][document_type]`, doc.documentType);
  });

  form._submissionMeta = { fields, documents };
  return form;
}
