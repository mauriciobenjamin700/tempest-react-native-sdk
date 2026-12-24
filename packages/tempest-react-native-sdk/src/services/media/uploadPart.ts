/**
 * Anything `createUploadFormData` can send: a picked file, a recording
 * (`AudioRecording`), a photo (`CameraPicture`) or any local `uri`. Only `uri`
 * is required; a missing `name` or `mimeType` is derived from the `uri`.
 */
export type UploadFileInput = {
  /** Local URI (`file://` / `content://` on native, `blob:`/data URL on web). */
  uri: string;
  /** File name sent in the part. Derived from `uri` (and `mimeType`) when absent. */
  name?: string;
  /** MIME type sent in the part. Inferred from the extension when absent. */
  mimeType?: string;
  /** Browser `File`, web only. */
  file?: File;
};

/** Type sent when neither `mimeType` nor an extension says what the file is. */
export const UPLOAD_FALLBACK_MIME_TYPE = 'application/octet-stream';

/**
 * MIME type per extension, for the files a phone app usually uploads: what
 * the camera, the image picker and the audio recorder write, plus common
 * documents.
 */
const MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  caf: 'audio/x-caf',
  '3gp': 'audio/3gpp',
  wav: 'audio/wav',
  webm: 'audio/webm',
  ogg: 'audio/ogg',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  pdf: 'application/pdf',
  txt: 'text/plain',
  csv: 'text/csv',
  json: 'application/json',
  zip: 'application/zip',
};

/** Extension per MIME type, the first one listed for it above. */
const EXTENSION_BY_MIME: Readonly<Record<string, string>> = Object.entries(
  MIME_BY_EXTENSION
).reduce<Record<string, string>>((table, [extension, mime]) => {
  if (!(mime in table)) table[mime] = extension;
  return table;
}, {});

/**
 * The extension at the end of a file name or path, lowercased.
 *
 * @param name - A name or path, already without query and fragment.
 * @returns The extension, or `null` when there is none.
 */
function extensionOf(name: string): string | null {
  const match = /\.([a-z0-9]+)$/i.exec(name);
  return match?.[1]?.toLowerCase() ?? null;
}

/**
 * The last path segment of a local URI, decoded, or `null` for URIs that have
 * no meaningful one (`blob:`, `data:`).
 *
 * @param uri - The URI.
 * @returns The segment, or `null`.
 */
function lastSegment(uri: string): string | null {
  if (/^(?:blob|data):/i.test(uri)) return null;
  const path = uri.replace(/[?#].*$/, '');
  const segment = path.slice(path.lastIndexOf('/') + 1);
  if (segment.length === 0) return null;
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * The MIME type a `data:` URI declares.
 *
 * @param uri - The URI.
 * @returns The type, or `null` when it is not a data URI or declares none.
 */
function dataUriMime(uri: string): string | null {
  const match = /^data:([^;,]+)[;,]/i.exec(uri);
  return match?.[1]?.toLowerCase() ?? null;
}

/**
 * Resolve the name and type of one upload part.
 *
 * Keeps whatever the input already carries. A missing type comes from the
 * extension of the name or the URI (or the type a `data:` URI declares),
 * else `application/octet-stream`. A missing name is the last segment of the
 * URI, with the type's extension added when the segment has none; `blob:` and
 * `data:` URIs, which have no usable segment, get `upload-<n>.<ext>`.
 *
 * @param input - The file, recording or photo.
 * @param index - Its position in the upload, for the numbered fallback name.
 * @returns The `name` and `type` to send.
 */
export function resolveUploadPart(
  input: UploadFileInput,
  index: number
): { name: string; type: string } {
  const segment = input.name ?? lastSegment(input.uri);
  const fromExtension = segment === null ? null : extensionOf(segment);
  const type =
    input.mimeType ??
    (fromExtension === null ? undefined : MIME_BY_EXTENSION[fromExtension]) ??
    dataUriMime(input.uri) ??
    UPLOAD_FALLBACK_MIME_TYPE;
  if (input.name !== undefined) return { name: input.name, type };

  const extension = EXTENSION_BY_MIME[type];
  const suffix = extension === undefined ? '' : `.${extension}`;
  if (segment === null) return { name: `upload-${index + 1}${suffix}`, type };
  return { name: fromExtension === null ? `${segment}${suffix}` : segment, type };
}
