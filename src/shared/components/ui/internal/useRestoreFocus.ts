import { useEffect, useLayoutEffect, useRef } from 'react';
import { Platform } from 'react-native';

type FocusTarget = {
  focus?: () => void;
  isConnected?: boolean;
};

function isInDocument(target: FocusTarget): boolean {
  if (target.isConnected === false) return false;
  if (typeof document.contains === 'function') {
    return document.contains(target as unknown as Node);
  }
  return true;
}

/**
 * Captures `document.activeElement` on web before focus moves into a floating
 * panel (once, to survive `StrictMode` double-invocation) and restores focus
 * to it on unmount in a `useEffect` cleanup (after the `Modal` focus trap
 * tears down) if the element is still in the document.
 */
export function useRestoreFocus(): void {
  const capturedRef = useRef(false);
  const previousRef = useRef<FocusTarget | null>(null);

  useLayoutEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || capturedRef.current) return;
    capturedRef.current = true;
    previousRef.current = document.activeElement as FocusTarget | null;
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    return () => {
      const previous = previousRef.current;
      if (previous && typeof document !== 'undefined' && isInDocument(previous)) {
        previous.focus?.();
      }
    };
  }, []);
}
