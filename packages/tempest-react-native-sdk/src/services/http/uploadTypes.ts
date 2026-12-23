import type { CsrfOptions } from './csrf';

/** Progress of an upload, as the XHR upload channel reports it. */
export interface UploadProgressEvent {
  loaded: number;
  total: number;
  /** Fraction between 0 and 1, or `null` when the total is unknown. */
  fraction: number | null;
  lengthComputable: boolean;
}

/**
 * Options of `uploadWithProgress`. Same fields as the web SDK, with native
 * notes:
 * - `body`: on Android/iOS a file goes in a `FormData` part as
 *   `{ uri, name, type }` (what `expo-image-picker`/`expo-document-picker`
 *   return); a `Blob` body works too.
 * - `credentialOrigin`: defaults to the page origin on web; Android/iOS have
 *   no page, so it falls back to `url` itself (the token goes where `url`
 *   points). Set it to your API origin when `url` may come from a server.
 * - `sessionKey`: the native `createTempestAuth` exposes no `sessionKey`, so
 *   the upload is bound to a session only when `sessionKey` is passed.
 * - `redirect: "error"`: on Android/iOS the native stack (OkHttp,
 *   NSURLSession) follows redirects even with `redirect: "manual"`, so the
 *   redirect is refused when the answer arrives (`REDIRECT_REFUSED`), not
 *   before the body reaches the other host.
 */
export interface UploadWithProgressOptions {
  url: string;
  body: FormData | Blob;
  method?: 'POST' | 'PUT' | 'PATCH';
  headers?: Record<string, string>;
  getToken?: () => string | null | undefined;
  sessionKey?: () => string | number | null | undefined;
  credentialOrigin?: string;
  trustedOrigins?: readonly string[];
  withCredentials?: boolean;
  csrf?: boolean | CsrfOptions;
  onProgress?: (event: UploadProgressEvent) => void;
  signal?: AbortSignal;
  parser?: (raw: string) => unknown;
  /** `X-Request-ID` per request; return `""` to disable. */
  requestId?: () => string;
  redirect?: 'follow' | 'error';
}
