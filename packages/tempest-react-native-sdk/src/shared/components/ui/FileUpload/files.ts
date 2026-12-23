import { Platform } from 'react-native';

import { matchesAccept } from '../../../../services/media/fileAccept';
import { resolveUploadPart, type UploadFileInput } from '../../../../services/media/uploadPart';

/**
 * One picked file. Stands in for the DOM `File` of the web SDK: on Android and
 * iOS a picked document is a local `uri`, not an in-memory object. On web
 * `file` carries the browser `File` as well.
 */
export type FileUploadFile = {
  /** Local URI (`file://` / `content://` on native, `blob:`/data URL on web). */
  uri: string;
  /** Original file name. */
  name: string;
  /** Size in bytes, when the platform reports it. */
  size?: number;
  /** MIME type, when the platform reports it. */
  mimeType?: string;
  /** Browser `File`, web only. */
  file?: File;
};

/** Why a picked file was refused. Same union as the web SDK. */
export type FileUploadRejection = { file: FileUploadFile; reason: 'size' | 'type' };

/**
 * Formats a byte count the way the web SDK `FileUpload` lists it.
 *
 * @param bytes - Size in bytes.
 * @returns e.g. `"512 B"`, `"1.5 KB"`, `"2.0 MB"`.
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Splits picked files into accepted and rejected, by `accept` then `maxSize`,
 * like the web SDK: the picker filter is only a hint.
 *
 * @param files - What the picker returned.
 * @param accept - The `accept` list.
 * @param maxSize - Max size in bytes.
 * @returns Accepted files and rejections.
 */
export function partitionFiles(
  files: readonly FileUploadFile[],
  accept: string | undefined,
  maxSize: number | undefined
): { accepted: FileUploadFile[]; rejected: FileUploadRejection[] } {
  const accepted: FileUploadFile[] = [];
  const rejected: FileUploadRejection[] = [];
  for (const file of files) {
    if (!matchesAccept(file, accept)) {
      rejected.push({ file, reason: 'type' });
    } else if (maxSize && file.size !== undefined && file.size > maxSize) {
      rejected.push({ file, reason: 'size' });
    } else {
      accepted.push(file);
    }
  }
  return { accepted, rejected };
}

/**
 * Builds the `FormData` for uploading picked files with `HttpClient` (which
 * sends `FormData` as-is, with the longer upload timeout).
 *
 * React Native's `FormData` takes `{ uri, name, type }` for a file part while
 * the browser needs the real `File`, so each part is appended in the shape
 * the running platform understands — the step a consumer would otherwise get
 * wrong on one of the two.
 *
 * Takes more than `FileUpload` files: a recording (`AudioRecording`), a photo
 * (`CameraPicture`) or any `{ uri }` goes as is. A missing `name` is derived
 * from the `uri` (with the extension of the type when the `uri` has none,
 * `upload-<n>.<ext>` for `blob:`/`data:` URIs) and a missing `mimeType` from
 * the extension, falling back to `application/octet-stream`.
 *
 * @param files - Files from `FileUpload`, recordings, photos or `{ uri }`.
 * @param fieldName - Form field of every file part. Default `"file"`.
 * @param fields - Extra text fields.
 * @returns The populated `FormData`.
 *
 * @example
 * await http.post('/uploads', createUploadFormData(files, 'files'));
 */
export function createUploadFormData(
  files: readonly UploadFileInput[],
  fieldName = 'file',
  fields: Record<string, string> = {}
): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    form.append(key, value);
  }
  files.forEach((file, index) => {
    const { name, type } = resolveUploadPart(file, index);
    if (Platform.OS === 'web' && file.file) {
      form.append(fieldName, file.file, name);
    } else {
      form.append(fieldName, { uri: file.uri, name, type } as unknown as Blob);
    }
  });
  return form;
}
