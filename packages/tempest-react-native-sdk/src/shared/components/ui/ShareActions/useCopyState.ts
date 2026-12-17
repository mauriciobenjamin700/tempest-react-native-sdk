import { useEffect, useRef, useState } from 'react';

import { copyLinkToClipboard } from '../../../../services/media/nativeShare';

const COPIED_RESET_MS = 2000;

/** State of the "copy link" button. */
export type CopyState = 'idle' | 'copied' | 'manual';

/**
 * Copy flow of `ShareActions`: `"copied"` for two seconds after a successful
 * copy, `"manual"` (show the link for a long-press copy) when the clipboard
 * refused. The reset timer is cleared on unmount.
 */
export function useCopyState(url: string, onCopy?: (copied: boolean) => void) {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    },
    []
  );

  const copy = async (): Promise<void> => {
    const copied = await copyLinkToClipboard(url);
    if (timer.current !== null) {
      clearTimeout(timer.current);
    }
    if (copied) {
      setState('copied');
      timer.current = setTimeout(() => setState('idle'), COPIED_RESET_MS);
    } else {
      setState('manual');
    }
    onCopy?.(copied);
  };

  return { state, copy };
}
