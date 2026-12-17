import { useEffect, useState } from 'react';

/**
 * Tracks the "back online" flash of an {@link OfflineIndicator}: `true` for
 * `flashMs` after the connection returns from offline, never on the first
 * online render. `flashMs <= 0` disables the flash.
 *
 * The offline-to-online edge is detected during render with a state copy of
 * the previous value (no ref read in render), and only the timer lives in an
 * effect.
 *
 * @param online - Current connectivity.
 * @param flashMs - Flash duration in ms.
 */
export function useOnlineFlash(online: boolean, flashMs: number): boolean {
  const [previous, setPrevious] = useState(online);
  const [flash, setFlash] = useState(false);

  if (previous !== online) {
    setPrevious(online);
    setFlash(online && flashMs > 0);
  }

  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(false), flashMs);
    return () => clearTimeout(id);
  }, [flash, flashMs]);

  return flash;
}
