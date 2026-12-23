import { Platform } from 'react-native';

/**
 * How a share attempt ended. Same union as the web SDK `ShareOutcome`; the one
 * type behind `useShare` (`/share`) and `shareNatively`/`ShareButton`/
 * `ShareActions` (`/media`, `/ui`).
 */
export type ShareOutcome = 'shared' | 'cancelled' | 'unsupported' | 'failed';

/**
 * Fold a link into the message text, once. Ported from the web SDK
 * `shareText`: a `wa.me` link and most share targets (Android's share intent
 * has no separate URL field) only carry a message, so the link has to live
 * inside it. A text that already contains the link is returned unchanged.
 *
 * @param text - The message, possibly empty.
 * @param url - The link, possibly empty.
 * @returns `text` and `url` joined by a line break, or whichever one exists.
 */
export function shareText(text: string | undefined, url: string | undefined): string {
  if (!url) return text ?? '';
  if (!text) return url;
  return text.includes(url) ? text : `${text}\n${url}`;
}

/**
 * Whether the system share sheet exists: always on Android and iOS; on web
 * only where the browser has `navigator.share`, which is what React Native
 * Web's `Share` calls. The choice is by capability, like the web SDK.
 *
 * @returns Whether a share sheet can open.
 */
export function isShareSupported(): boolean {
  if (Platform.OS !== 'web') return true;
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}
