import { useCallback, useEffect, useRef, useState } from 'react';
import * as Clipboard from 'expo-clipboard';

/** Options for {@link useClipboard}. */
export interface UseClipboardOptions {
  /** Time (ms) before `copied` resets to `false`. `1500` by default. */
  resetAfter?: number;
}

/** Value returned by {@link useClipboard}. */
export interface UseClipboardResult {
  /** `true` briefly after a successful copy. */
  copied: boolean;
  /** Copies a string. Resolves `true` on success. */
  copy: (text: string) => Promise<boolean>;
  /** Resets the `copied` flag now. */
  reset: () => void;
}

/**
 * Clipboard write with a transient `copied` flag for UI feedback.
 *
 * Native port of the web SDK's `useClipboard`, built on `expo-clipboard`'s
 * `setStringAsync` instead of `navigator.clipboard` + `execCommand`. On the
 * web `setStringAsync` reports whether the browser accepted the write; on
 * Android and iOS it always resolves `true`. A rejection resolves `copy` to
 * `false` and leaves `copied` off. Copying again restarts the countdown.
 *
 * @param options `resetAfter`.
 * @returns `{ copied, copy, reset }`.
 */
export function useClipboard(options: UseClipboardOptions = {}): UseClipboardResult {
  const { resetAfter = 1500 } = options;
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reset = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    setCopied(false);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const copy = useCallback(
    async (text: string) => {
      let ok: boolean;
      try {
        ok = (await Clipboard.setStringAsync(text)) !== false;
      } catch {
        ok = false;
      }
      if (!ok) return false;
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), resetAfter);
      return true;
    },
    [resetAfter]
  );

  return { copied, copy, reset };
}
