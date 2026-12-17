import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';

/**
 * A local file to share. Native divergence: the web SDK takes browser `File`
 * objects; here a file is a local URI (`file://…`, e.g. from the camera, an
 * image manipulation or a download), shared through `expo-sharing`.
 */
export interface ShareFile {
  /** Local file URI. */
  uri: string;
  /** MIME type (Android intent type, iOS extension fallback). */
  mimeType?: string;
  /** Uniform Type Identifier (iOS). */
  uti?: string;
}

/** What {@link share} sends to the system share sheet. */
export interface SharePayload {
  title?: string;
  text?: string;
  url?: string;
  /**
   * Files to share. Only one file per share is supported by `expo-sharing`, and
   * it travels without `text`/`url`; more than one reports `unsupported`.
   */
  files?: ShareFile[];
}

/** Uniform result of {@link share}. */
export interface ShareResult {
  /** True when the share sheet completed. */
  shared: boolean;
  /** True when the platform cannot share this payload. */
  unsupported: boolean;
  /** True when the user dismissed the sheet (iOS reports it; Android cannot). */
  cancelled: boolean;
  error?: unknown;
}

const UNSUPPORTED: ShareResult = { shared: false, unsupported: true, cancelled: false };

/**
 * Fold a link into the message text, once — Android's share intent has no
 * separate URL field, and most targets keep only the text.
 *
 * @param text - The message, possibly empty.
 * @param url - The link, possibly empty.
 * @returns `text` and `url` joined by a line break, or whichever exists.
 */
export function shareText(text: string | undefined, url: string | undefined): string {
  if (!url) return text ?? '';
  if (!text) return url;
  return text.includes(url) ? text : `${text}\n${url}`;
}

/**
 * Whether the system share sheet is available: always on Android/iOS, and on
 * web only where the Web Share API exists.
 *
 * @returns Whether {@link share} can open a sheet.
 */
export function isShareSupported(): boolean {
  if (Platform.OS !== 'web') return true;
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

/**
 * Share one local file through `expo-sharing`.
 *
 * @param file - The file.
 * @param title - Dialog title (Android, web).
 * @returns The uniform result.
 */
async function shareFile(file: ShareFile, title: string | undefined): Promise<ShareResult> {
  if (!(await Sharing.isAvailableAsync())) return UNSUPPORTED;
  await Sharing.shareAsync(file.uri, {
    ...(file.mimeType ? { mimeType: file.mimeType } : {}),
    ...(file.uti ? { UTI: file.uti } : {}),
    ...(title ? { dialogTitle: title } : {}),
  });
  return { shared: true, unsupported: false, cancelled: false };
}

/**
 * Open the system share sheet with a uniform result, like the web SDK's
 * `share`. Text and links use React Native's `Share` (iOS keeps `url` apart;
 * Android receives it folded into the message); files use `expo-sharing`.
 *
 * Native caveat: Android does not report a dismissed sheet, so `shared: true`
 * there means "the sheet opened", and `expo-sharing` reports no cancel either.
 *
 * @param payload - Title, text, url or files.
 * @returns The outcome. Never rejects.
 */
export async function share(payload: SharePayload): Promise<ShareResult> {
  try {
    if (payload.files && payload.files.length > 0) {
      if (payload.files.length > 1) return UNSUPPORTED;
      return await shareFile(payload.files[0], payload.title);
    }
    if (!isShareSupported()) return UNSUPPORTED;
    const keepUrl = Platform.OS === 'ios' && Boolean(payload.url);
    const message = keepUrl ? (payload.text ?? '') : shareText(payload.text, payload.url);
    const result = await Share.share(
      {
        ...(payload.title ? { title: payload.title } : {}),
        ...(message ? { message } : {}),
        ...(keepUrl ? { url: payload.url as string } : {}),
      } as Parameters<typeof Share.share>[0],
      payload.title ? { dialogTitle: payload.title, subject: payload.title } : undefined
    );
    if (result.action === Share.dismissedAction) {
      return { shared: false, unsupported: false, cancelled: true };
    }
    return { shared: true, unsupported: false, cancelled: false };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { shared: false, unsupported: false, cancelled: true };
    }
    return { shared: false, unsupported: false, cancelled: false, error };
  }
}

/**
 * Copy text to the clipboard with `expo-clipboard`.
 *
 * @param text - The text to copy.
 * @returns Whether the copy succeeded.
 */
export async function writeToClipboard(text: string): Promise<boolean> {
  try {
    return await Clipboard.setStringAsync(text);
  } catch {
    return false;
  }
}
