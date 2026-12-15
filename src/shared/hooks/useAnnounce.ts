import { useCallback, useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

import {
  announceOnWeb,
  clearWebRegions,
  ensureWebRegions,
  type AnnouncePoliteness,
} from './webAnnouncer';

export type { AnnouncePoliteness };

/**
 * Announces a message to screen readers from anywhere: a hook, an event
 * handler, a plain function outside React.
 *
 * On Android and iOS it calls `AccessibilityInfo.announceForAccessibilityWithOptions`:
 * `"polite"` queues behind current speech at low priority, `"assertive"`
 * interrupts at high priority (both options are honoured by iOS; Android
 * TalkBack announces immediately either way). On the web it keeps the web
 * SDK's shared pair of DOM live regions, since react-native-web's
 * `announceForAccessibility` is a no-op. Empty messages are ignored.
 *
 * Same API as the web SDK's `announce`.
 *
 * @param message Text to read out.
 * @param politeness `"polite"` (default) or `"assertive"`.
 */
export function announce(message: string, politeness: AnnouncePoliteness = 'polite'): void {
  if (!message) return;
  if (Platform.OS === 'web') {
    announceOnWeb(message, politeness);
    return;
  }
  AccessibilityInfo.announceForAccessibilityWithOptions(
    message,
    politeness === 'assertive' ? { queue: false, priority: 'high' } : { queue: true, priority: 'low' }
  );
}

/**
 * Removes the web live regions and cancels pending cleanups (test teardown,
 * micro-frontends). A no-op on Android and iOS, which have no regions.
 *
 * Same API as the web SDK's `clearAnnouncer`.
 */
export function clearAnnouncer(): void {
  clearWebRegions();
}

/**
 * Returns a stable `announce(message, politeness?)` for transient messages a
 * screen reader user cannot see: a filter narrowed a list, a row saved, an
 * upload failed. Not for content already on screen with a role.
 *
 * On the web, mounting creates the live regions ahead of the first message,
 * which assistive technology needs to register them. Never wrap streaming
 * text: announce its edges instead. Same API as the web SDK's `useAnnounce`.
 *
 * @returns A stable announce function.
 */
export function useAnnounce(): (message: string, politeness?: AnnouncePoliteness) => void {
  useEffect(() => {
    if (Platform.OS === 'web') ensureWebRegions();
  }, []);

  return useCallback(
    (message: string, politeness: AnnouncePoliteness = 'polite') => announce(message, politeness),
    []
  );
}
