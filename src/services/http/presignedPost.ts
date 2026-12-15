import { TempestApiError } from './errors';
import { sdkApiError } from './uploadAnswer';
import type { UploadProgressEvent } from './uploadTypes';
import { uploadWithProgress } from './uploadWithProgress';

/**
 * A pre-signed `POST` form, as `tempest-fastapi-sdk` hands it out. Snake case
 * on purpose: it is the wire shape.
 */
export interface PresignedPost {
  url: string;
  fields: Record<string, string>;
  max_bytes: number;
}

/**
 * A file picked on Android/iOS (`expo-image-picker`, `expo-document-picker`):
 * React Native's `FormData` uploads it from `uri`. `size` enables the
 * `max_bytes` precheck.
 */
export interface NativeUploadFile {
  uri: string;
  name?: string;
  type?: string;
  size?: number;
}

/** Options of {@link uploadPresignedPost}. Same as the web SDK. */
export interface UploadPresignedPostOptions {
  onProgress?: (event: UploadProgressEvent) => void;
  signal?: AbortSignal;
  /** File name of the `file` part. */
  fileName?: string;
}

type S3Key = 'tempest.error.fileTooLarge' | 'tempest.error.fileTooSmall' | 'tempest.error.signedUrlInvalid';

const S3_ERRORS: Readonly<Record<string, { status: number; code: string; key: S3Key }>> = {
  EntityTooLarge: { status: 413, code: 'FILE_TOO_LARGE', key: 'tempest.error.fileTooLarge' },
  EntityTooSmall: { status: 400, code: 'FILE_TOO_SMALL', key: 'tempest.error.fileTooSmall' },
  AccessDenied: { status: 403, code: 'SIGNED_URL_INVALID', key: 'tempest.error.signedUrlInvalid' },
};

const EXPIRED_POLICY = /policy expired/i;

/**
 * Text of the first `<tag>` of an S3 XML error body.
 *
 * @param xml - Body.
 * @param tag - Element name.
 * @returns The text, or `undefined`.
 */
function xmlText(xml: string, tag: string): string | undefined {
  return new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(xml)?.[1];
}

/**
 * Rewrites an S3 XML error into the local backend's code and status.
 *
 * @param error - What the upload rejected with.
 * @returns The error to surface.
 */
function normalizeError(error: unknown): unknown {
  if (!(error instanceof TempestApiError) || typeof error.body !== 'string') return error;
  const s3Code = xmlText(error.body, 'Code');
  if (!s3Code) return error;
  const message = xmlText(error.body, 'Message') ?? '';
  const requestId = xmlText(error.body, 'RequestId') ?? error.requestId;
  if (s3Code === 'AccessDenied' && EXPIRED_POLICY.test(message)) {
    return sdkApiError({ status: 403, code: 'SIGNED_URL_EXPIRED', requestId, body: error.body }, 'tempest.error.signedUrlExpired');
  }
  const mapped = S3_ERRORS[s3Code];
  if (mapped) return sdkApiError({ status: mapped.status, code: mapped.code, requestId, body: error.body }, mapped.key);
  return new TempestApiError({ status: error.status, code: s3Code, detail: message || error.detail, requestId, body: error.body });
}

/**
 * Uploads a file straight to storage through a pre-signed `POST` form. Same
 * contract as the web SDK: fields in order, the file last in the `file` part,
 * no credential or custom header, a file over `max_bytes` refused before
 * sending (`413 FILE_TOO_LARGE`), and S3 XML errors normalized to the local
 * backend codes (`FILE_TOO_LARGE`, `FILE_TOO_SMALL`, `SIGNED_URL_INVALID`,
 * `SIGNED_URL_EXPIRED`).
 *
 * Divergence: besides a `Blob`, `file` accepts a {@link NativeUploadFile}
 * (`{ uri, name, type, size }`), the shape a picker returns on Android/iOS;
 * without `size` the precheck is skipped and the signed policy decides.
 *
 * @param post - The form the API handed out.
 * @param file - Blob or picked file.
 * @param options - Progress, abort signal and file name.
 * @returns Resolves when storage accepted the file.
 */
export async function uploadPresignedPost(
  post: PresignedPost,
  file: Blob | NativeUploadFile,
  options: UploadPresignedPostOptions = {}
): Promise<void> {
  const { onProgress, signal, fileName } = options;
  const size = (file as { size?: unknown }).size;
  if (typeof size === 'number' && size > post.max_bytes) {
    throw sdkApiError({ status: 413, code: 'FILE_TOO_LARGE' }, 'tempest.error.fileOverLimit', { size, limit: post.max_bytes });
  }
  const form = new FormData();
  for (const [name, value] of Object.entries(post.fields)) form.append(name, value);
  if ('uri' in file) {
    const name = fileName ?? file.name ?? file.uri.split('/').pop() ?? 'file';
    form.append('file', { uri: file.uri, name, type: file.type ?? 'application/octet-stream' } as unknown as Blob);
  } else if (fileName !== undefined) form.append('file', file, fileName);
  else form.append('file', file);
  try {
    await uploadWithProgress({
      url: post.url,
      body: form,
      method: 'POST',
      requestId: () => '',
      withCredentials: false,
      onProgress,
      signal,
      parser: () => undefined,
    });
  } catch (error) {
    throw normalizeError(error);
  }
}
