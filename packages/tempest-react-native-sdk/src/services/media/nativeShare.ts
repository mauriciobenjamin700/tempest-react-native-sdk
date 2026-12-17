import { Linking, Platform, Share } from 'react-native';

import { requireExpoClipboard } from './expoModules';
import { shareText, whatsAppShareUrl } from './shareText';

/** Result of a share attempt. Same union as the web SDK `ShareOutcome`. */
export type ShareOutcome = 'shared' | 'cancelled' | 'unsupported' | 'failed';

/** What {@link shareNatively} sends to the system share sheet. */
export type NativeShareContent = {
  title?: string;
  text?: string;
  url: string;
};

/**
 * Whether the system share sheet exists. Always on Android and iOS; on web
 * only where the browser has `navigator.share`, which is what React Native
 * Web's `Share` calls. The choice is by capability, like the web SDK.
 *
 * @returns `true` when {@link shareNatively} can open a sheet.
 */
export function isNativeShareAvailable(): boolean {
  if (Platform.OS !== 'web') {
    return true;
  }
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

/**
 * Opens the system share sheet through React Native's `Share`. Never
 * rejects. The link is folded into the message because Android ignores the
 * separate `url` field; iOS reports a dismissal as `"cancelled"`, while
 * Android cannot tell, so it always reports `"shared"`.
 *
 * @param content - Title, text and link.
 * @returns The outcome.
 */
export async function shareNatively(content: NativeShareContent): Promise<ShareOutcome> {
  if (!isNativeShareAvailable()) {
    return 'unsupported';
  }
  try {
    const result = await Share.share(
      { title: content.title, message: shareText(content.text, content.url) },
      { dialogTitle: content.title, subject: content.title }
    );
    return result.action === Share.dismissedAction ? 'cancelled' : 'shared';
  } catch (error) {
    return error instanceof Error && error.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}

/**
 * Opens WhatsApp with the message (and link) typed, through `wa.me`.
 *
 * @param text - Message text.
 * @param url - Link appended unless the text already contains it.
 * @returns Whether the URL could be opened.
 */
export async function openWhatsAppShare(text: string | undefined, url: string): Promise<boolean> {
  try {
    await Linking.openURL(whatsAppShareUrl(shareText(text, url)));
    return true;
  } catch {
    return false;
  }
}

/**
 * Copies a link with `expo-clipboard`. Resolves `false` instead of rejecting
 * when the clipboard refuses (web browsers may), so the caller can show the
 * link for a manual copy.
 *
 * @param url - The link.
 * @returns Whether the clipboard took it.
 */
export async function copyLinkToClipboard(url: string): Promise<boolean> {
  try {
    return await requireExpoClipboard().setStringAsync(url);
  } catch {
    return false;
  }
}
