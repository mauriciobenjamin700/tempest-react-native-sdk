import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Announces `message` via `AccessibilityInfo.announceForAccessibility` on iOS
 * whenever `message` changes after mount. Does nothing on mount, on Android/web,
 * or when `message` is empty/undefined.
 *
 * @param message - Text to announce on change.
 */
export function useAnnounceOnIos(message: string | undefined): void {
  const previousRef = useRef<string | undefined>(message);

  useEffect(() => {
    if (previousRef.current === message) return;
    previousRef.current = message;
    if (Platform.OS === 'ios' && message) {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [message]);
}
