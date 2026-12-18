import { useCallback, useState } from 'react';

import { useInterval } from './useInterval';

/** State returned by {@link useTypewriter}. */
export interface UseTypewriterResult {
  /** The prefix of `text` revealed so far. */
  displayedText: string;
  /** `true` once the whole string is on screen. */
  isComplete: boolean;
  /** Reveals the rest immediately; wire it to a tap. */
  skip: () => void;
}

/**
 * Reveals a string one character at a time.
 *
 * Changing `text` restarts the reveal; the reset happens during render, so
 * the new string never flashes in full for a frame. A `speedMs` of `0` or
 * less renders instantly, which is the hook-safe way to honour reduced
 * motion (pair it with `usePrefersReducedMotion`). Always offer `skip`.
 *
 * Same API as the web SDK's `useTypewriter`.
 *
 * @param text The full string. Nullish is treated as empty.
 * @param speedMs Delay between characters.
 * @returns The revealed prefix, whether it finished, and `skip`.
 */
export function useTypewriter(text: string, speedMs: number): UseTypewriterResult {
  const safeText = text ?? '';
  const initialCount = speedMs > 0 ? 0 : safeText.length;

  const [renderedText, setRenderedText] = useState(safeText);
  const [count, setCount] = useState(initialCount);

  if (renderedText !== safeText) {
    setRenderedText(safeText);
    setCount(initialCount);
  }

  const revealed = speedMs > 0 ? Math.min(count, safeText.length) : safeText.length;

  useInterval(
    () => setCount((current) => current + 1),
    speedMs > 0 && revealed < safeText.length ? speedMs : null
  );

  const skip = useCallback(() => setCount(safeText.length), [safeText.length]);

  return {
    displayedText: safeText.slice(0, revealed),
    isComplete: revealed >= safeText.length,
    skip,
  };
}
